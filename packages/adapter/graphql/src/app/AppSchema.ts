import { listens } from '@fougere/core';
import { upperFirst } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';
import { HandlerOperations } from '../operation/HandlerOperations.js';
import type { OperationMeta } from '../operation/OperationMeta.js';
import type { AppLike, FrondHandler, FrondLike } from './AppLike.js';
import { EntityTypes } from './EntityTypes.js';
import { FrondTypeNames } from './FrondTypeNames.js';

export interface RegisterAllOptions {
  /** Keep only the addresses this answers true for. Default: every address served. */
  filter?: (address: string, frondName: string) => boolean;
  /** Surface name for filtering (e.g. 'graphql', 'rest'). Uses frond.config.ts surfaces if set. */
  surface?: string;
}

/** The types and root fields an app gives a GraphQL schema: every address its process serves, then the relations. */
export class AppSchema {
  private readonly entities: EntityTypes;

  constructor(
    private readonly draft: SchemaDraft,
    private readonly app: AppLike,
    private readonly options: RegisterAllOptions = {},
  ) {
    this.entities = new EntityTypes(draft, app);
  }

  register(): void {
    for (const frond of this.app.fronds) {
      if (Object.hasOwn(this.app.remotes ?? {}, frond.name)) continue;
      for (const address of new Set(frond.handlers.map((handler) => handler.address)))
        this.registerAddress(frond, address);
    }
    this.entities.relate();
  }

  private registerAddress(frond: FrondLike, address: string): void {
    const { surface, filter } = this.options;
    const facade = this.app.facadeFor(address, surface);
    const handler = this.handlerAt(frond, address);
    if (
      !facade ||
      (filter && !filter(address, frond.name)) ||
      (!surface && handler?.exposed === false)
    )
      return;

    const operations = this.operationsAt(address);
    if (operations.size === 0) return;

    const names = new FrondTypeNames(frond.name);
    const name = upperFirst(address);
    const typeName = names.nameFor(address);
    const rows = operations.get('list')?.output ?? operations.get('findById')?.output;
    const entity = rows && this.entities.find(rows);
    if (entity) entity.facade ??= facade;

    new HandlerOperations(this.draft, {
      name,
      typeName,
      type: rows && this.entities.typeOf(rows, typeName),
      facade,
      operations,
      inputOwner: (view) => this.entities.ownerOf(view),
      origin: `${frond.name}/${handler?.ctor?.name ?? `${name}Handler`}`,
      viewType: (view, operation) =>
        this.entities.typeOf(view, names.ofAnswer(address, operation)),
    }).register();
  }

  private handlerAt({ handlers }: FrondLike, address: string): FrondHandler | undefined {
    const { surface } = this.options;
    const atAddress = handlers.filter((handler) => handler.address === address);

    return (
      (surface ? atAddress.find((handler) => handler.surface === surface) : undefined) ??
      atAddress.find((handler) => !handler.surface)
    );
  }

  /** Those a caller of this process reaches: neither served elsewhere, nor called by an announcement. */
  private operationsAt(address: string): Map<string, OperationMeta> {
    const effective = this.app.operationsFor(address, this.options.surface);
    if (!effective)
      throw new Error(
        `GraphQL cannot project '${address}' without its EffectiveOperation table.`,
      );

    return new Map(
      [...effective].filter(([, meta]) => meta.placement !== 'remote' && !listens(meta)),
    );
  }
}
