import { NotFoundError, ServiceUnavailableError } from '@fougere/error';
import type { IdentityCard } from '../wire/card/IdentityCard.js';
import type { SchemaView } from '@fougere/schema';
import type { RemoteListener } from '../wire/RemoteListener.js';
import type { RemoteListeners } from '../wire/RemoteListeners.js';
import { RPC_ADDRESS } from '../wire/RpcAnswer.js';
import { SurfaceAddress } from '../wire/SurfaceAddress.js';
import type { Transport } from '../wire/Transport.js';
import { RemoteIndex, type RemoteRoute } from './RemoteIndex.js';
import { RemoteProcess } from './RemoteProcess.js';

/** Which process serves an address, stores an entity or listens to an event — read off the card of each, asked once it is needed. */
export class RemoteRouter implements RemoteListeners {
  private readonly processes: readonly RemoteProcess[];

  private index = new RemoteIndex([]);

  private indexed = false;

  /** One router per named surface a card states, so a name nobody serves makes none. */
  private readonly bySurface = new Map<string, RemoteRouter>();

  private discovering: Promise<void> | undefined;

  constructor(
    private readonly remotes: Readonly<Record<string, string>>,
    private readonly transportAt: (url: string) => Transport,
    private readonly surface?: string,
  ) {
    const urls = [...new Set(Object.values(remotes))];
    this.processes = urls.map(
      (url) =>
        new RemoteProcess(
          url,
          Object.keys(remotes).filter((frond) => remotes[frond] === url),
          transportAt,
        ),
    );
  }

  async route(address: string): Promise<RemoteRoute> {
    if (!this.index.routes.has(address)) await this.discover();

    return this.index.routes.get(address) ?? this.refuseUnrouted(address);
  }

  /** Who answers on a named surface, the default one when it is not named. */
  async onSurface(surface: string | undefined): Promise<RemoteRouter> {
    if (surface === undefined) return this;
    if (!this.index.surfaces.has(surface)) await this.discover();
    if (!this.index.surfaces.has(surface))
      throw new NotFoundError(
        `No process at an address in \`processes:\` answers on the surface '${surface}'.`,
      );

    const known =
      this.bySurface.get(surface) ??
      new RemoteRouter(this.remotes, this.transportAt, surface);
    this.bySurface.set(surface, known);

    return known;
  }

  /** The schema a remote STORES under an entity's name — `undefined` when none does. */
  async schemaOf(entity: string): Promise<SchemaView | undefined> {
    if (!this.index.schemas.has(entity)) await this.discover();

    return this.index.schemas.get(entity);
  }

  /** Who listens to an event elsewhere, and which remotes could not be asked. */
  async listenersOf(
    event: string,
  ): Promise<{ listeners: RemoteListener[]; unreachable: string[] }> {
    await this.discover();

    return {
      listeners: this.index.listeners.get(event) ?? [],
      unreachable: this.unread().flatMap(({ fronds }) => fronds),
    };
  }

  /** What each frond placed elsewhere says a page may call; one that does not answer is left out. */
  async pageCards(surface: string | undefined): Promise<IdentityCard['fronds']> {
    const router = await this.onSurface(surface).catch(() => undefined);
    await router?.discover().catch(() => undefined);

    return (router?.processes ?? [])
      .flatMap(({ card, fronds }) =>
        (card?.fronds ?? []).filter(({ name }) => fronds.includes(name)),
      )
      .map(({ name, entities, facades }) => ({
        name,
        entities,
        facades: facades
          .map((facade) => ({
            ...facade,
            ops: facade.ops.filter(({ listens }) => listens === undefined),
          }))
          .filter(({ ops }) => ops.length > 0),
        events: [],
      }));
  }

  /** One question at a time to the processes whose card is missing or old, whoever waits for it. */
  private discover(): Promise<void> {
    if (this.indexed && !this.processes.some((process) => process.isDue()))
      return Promise.resolve();

    return (this.discovering ??= this.readCards().finally(() => {
      this.discovering = undefined;
    }));
  }

  private async readCards(): Promise<void> {
    const due = this.processes.filter((process) => process.isDue());
    this.indexed = false;
    const address = SurfaceAddress.write(RPC_ADDRESS, this.surface);
    const asked = await Promise.allSettled(due.map((process) => process.ask(address)));

    this.index = new RemoteIndex(this.processes);
    this.indexed = true;
    const invalid = asked.find((one) => one.status === 'rejected');
    if (invalid) throw invalid.reason;
  }

  private unread(): RemoteProcess[] {
    return this.processes.filter((process) => !process.card);
  }

  private refuseUnrouted(address: string): never {
    const named = SurfaceAddress.write(address, this.surface);
    const unread = this.unread();
    if (unread.length > 0) {
      throw new ServiceUnavailableError(
        `No remote answered for '${named}'. Not reachable: ${unread.map((process) => process.whyUnread()).join(', ')}.`,
        { address },
      );
    }

    throw new NotFoundError(
      `Nothing serves '${named}', here or at any address in \`processes:\`. ` +
        'Add its frond to this app, or give the frond that serves it a process in `processes:`.',
      { address },
    );
  }
}
