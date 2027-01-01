import { FougereError } from '@fougere/error';
import { Card, type SchemaView } from '@fougere/schema';
import type { IdentityCard } from '../wire/card/IdentityCard.js';
import type { OperationKind } from '../wire/OperationKind.js';
import type { OperationsMap } from '../wire/OperationsMap.js';
import type { RemoteListener } from '../wire/RemoteListener.js';
import type { Transport } from '../wire/Transport.js';
import type { RemoteProcess } from './RemoteProcess.js';

export interface RemoteRoute {
  frond: string;
  transport: Transport;
  /** What each operation answers, rebuilt from the identity card. */
  outputs: OperationsMap;
  /** The ops an announcement calls there — what its card says each one `listens` to. */
  listening: Set<string>;
  /** What its card says each operation is. */
  kinds: Map<string, OperationKind>;
}

type CardFacade = IdentityCard['fronds'][number]['facades'][number];

/** What the cards of the other processes say together: who serves an address, stores an entity, listens to an event. */
export class RemoteIndex {
  readonly routes = new Map<string, RemoteRoute>();

  readonly schemas = new Map<string, SchemaView>();

  readonly listeners = new Map<string, RemoteListener[]>();

  readonly surfaces = new Set<string>();

  private readonly servedBy = new Map<string, RemoteProcess>();

  constructor(processes: readonly RemoteProcess[]) {
    for (const process of processes) this.read(process);
  }

  private read(process: RemoteProcess): void {
    for (const frond of process.card?.fronds ?? []) {
      for (const surface of frond.surfaces ?? []) this.surfaces.add(surface);
      for (const facade of frond.facades) {
        this.registerAddress(facade.name, process);
        this.routes.set(facade.name, this.routeTo(facade, frond.name, process.transport));
        this.addListeners(facade);
      }
      for (const entity of frond.entities)
        this.schemas.set(entity.name, Card.fromDescriptor(entity.schema).toSchema());
    }
  }

  private routeTo({ ops }: CardFacade, frond: string, transport: Transport): RemoteRoute {
    return {
      frond,
      transport,
      outputs: new Map(
        ops.flatMap(({ name, output, cardinality }) =>
          output
            ? [
                [
                  name,
                  { output: Card.fromDescriptor(output).toSchema(), cardinality },
                ] as const,
              ]
            : [],
        ),
      ),
      listening: new Set(ops.filter((op) => op.listens).map((op) => op.name)),
      kinds: new Map(ops.map((op) => [op.name, op.kind])),
    };
  }

  private addListeners({ name: address, ops }: CardFacade): void {
    for (const { listens, name: op } of ops) {
      if (listens)
        this.listeners.set(listens, [
          ...(this.listeners.get(listens) ?? []),
          { address, op },
        ]);
    }
  }

  /** An address is served by one process: two of them refuse, whatever order they answered in. */
  private registerAddress(address: string, process: RemoteProcess): void {
    const first = this.servedBy.get(address);
    if (first && first !== process) {
      throw new FougereError(
        `[claim] Two remotes serve '${address}': '${first}' and '${process}'. ` +
          'Place only one of them in `processes:`, or rename the handler in one of them.',
        { address },
      );
    }
    this.servedBy.set(address, process);
  }
}
