import { FougereError, NotFoundError, ServiceUnavailableError } from '@fougere/error';
import { Card, type SchemaView } from '@fougere/schema';
import type { RemoteListener } from '../module/fact/RemoteListener.js';
import type { RemoteListeners } from '../module/fact/RemoteListeners.js';
import type { IdentityCard } from '../wire/card/IdentityCard.js';
import { IdentityCardReader } from '../wire/card/IdentityCardReader.js';
import { Invocation } from '../wire/Invocation.js';
import type { OperationKind } from '../wire/OperationKind.js';
import type { OperationsMap } from '../wire/OperationsMap.js';
import { RPC_ADDRESS } from '../wire/RpcAnswer.js';
import type { Transport } from '../wire/Transport.js';

interface RemoteRoute {
  frond: string;
  transport: Transport;
  /** What each operation answers, rebuilt from the identity card. */
  outputs: OperationsMap;
  /** The ops an announcement calls there — what its card says each one `listens` to. */
  listening: Set<string>;
  /** What its card says each operation is. */
  kinds: Map<string, OperationKind>;
}

interface Remote {
  label: string;
  url: string;
}

type CardFacade = IdentityCard['fronds'][number]['facades'][number];

/** Which process serves an address, stores an entity or listens to a fact — read off the card of each, asked once it is needed. */
export class RemoteRouter implements RemoteListeners {
  private readonly routes = new Map<string, RemoteRoute>();

  private readonly remoteOf = new Map<string, Remote>();

  private readonly schemas = new Map<string, SchemaView>();

  private readonly listeners = new Map<string, RemoteListener[]>();

  /** The processes that have not answered yet, asked again at the next question they could answer. */
  private readonly pending: Map<string, string>;

  private discovering: Promise<void> | undefined;

  /** Why each of them did not. */
  private readonly failures = new Map<string, string>();

  constructor(remotes: Readonly<Record<string, string>>, private readonly transportAt: (url: string) => Transport) {
    this.pending = new Map(Object.entries(remotes));
  }

  async route(address: string): Promise<RemoteRoute> {
    if (!this.routes.has(address)) await this.discover();

    return this.routes.get(address) ?? this.refuseUnrouted(address);
  }

  /** The schema a remote STORES under an entity's name — `undefined` when none does. */
  async schemaOf(entity: string): Promise<SchemaView | undefined> {
    if (!this.schemas.has(entity)) await this.discover();

    return this.schemas.get(entity);
  }

  /** Who listens to a fact elsewhere, and which remotes could not be asked. */
  async listenersOf(fact: string): Promise<{ listeners: RemoteListener[]; unreachable: string[] }> {
    await this.discover();

    return { listeners: this.listeners.get(fact) ?? [], unreachable: [...this.pending.keys()] };
  }

  /** One question at a time to the processes that have not answered, whoever waits for it. */
  private discover(): Promise<void> {
    if (this.pending.size === 0) return Promise.resolve();

    return this.discovering ??= this.askPending().finally(() => { this.discovering = undefined; });
  }

  private async askPending(): Promise<void> {
    const reached = await Promise.all([...this.pending].map(([label, url]) => this.ask({ label, url })));
    for (const one of reached) {
      if (!one) continue;
      this.pending.delete(one.remote.label);
      this.register(one.remote, one.transport, IdentityCardReader.read(one.answer, `Remote '${one.remote.label}' (${one.remote.url})`));
    }
  }

  private async ask(remote: Remote): Promise<{ remote: Remote; transport: Transport; answer: unknown } | undefined> {
    const transport = this.transportAt(remote.url);
    try {
      const answer = await transport({ address: RPC_ADDRESS, op: 'discover' }, Invocation.empty);
      this.failures.delete(remote.label);

      return { remote, transport, answer };
    } catch (error) {
      this.failures.set(remote.label, (error as Error)?.message ?? String(error));

      return undefined;
    }
  }

  private register(remote: Remote, transport: Transport, card: IdentityCard): void {
    for (const frond of card.fronds) {
      for (const facade of frond.facades) {
        this.claim(facade.name, remote);
        this.routes.set(facade.name, this.routeTo(facade, frond.name, transport));
        this.registerListeners(facade);
      }
      for (const entity of frond.entities) this.schemas.set(entity.name, Card.fromDescriptor(entity.schema).toSchema());
    }
  }

  private routeTo({ ops }: CardFacade, frond: string, transport: Transport): RemoteRoute {
    return {
      frond,
      transport,
      outputs: new Map(ops.flatMap(({ name, output, cardinality }) =>
        (output ? [[name, { output: Card.fromDescriptor(output).toSchema(), cardinality }] as const] : []))),
      listening: new Set(ops.filter((op) => op.listens).map((op) => op.name)),
      kinds: new Map(ops.map((op) => [op.name, op.kind])),
    };
  }

  private registerListeners({ name: address, ops }: CardFacade): void {
    for (const { listens, name: op } of ops) {
      if (listens) this.listeners.set(listens, [...(this.listeners.get(listens) ?? []), { address, op }]);
    }
  }

  /** An address is served by one process: two of them refuse, whatever order they answered in. */
  private claim(address: string, remote: Remote): void {
    const first = this.remoteOf.get(address);
    if (first && first.url !== remote.url) {
      throw new FougereError(
        `[claim] Two remotes serve '${address}': '${first.label}' and '${remote.label}'. `
        + 'Place only one of them in `processes:`, or rename the handler in one of them.',
        { address },
      );
    }
    this.remoteOf.set(address, remote);
  }

  private refuseUnrouted(address: string): never {
    if (this.pending.size > 0) {
      throw new ServiceUnavailableError(
        `No remote answered for '${address}'. Not reachable: ${this.unreachable().join(', ')}.`,
        { address },
      );
    }

    throw new NotFoundError(
      `Nothing serves '${address}', here or at any address in \`processes:\`. `
      + 'Add its frond to this app, or give the frond that serves it a process in `processes:`.',
      { address },
    );
  }

  private unreachable(): string[] {
    return [...this.pending.keys()].map((label) => {
      const failure = this.failures.get(label);

      return failure === undefined ? label : `${label} (rpc.discover: ${failure})`;
    });
  }
}
