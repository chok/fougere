import type { SchemaView } from '@fougere/schema';
import type { QueriedEntities } from '../storage/FougereClient.js';
import type { QueriedTable } from '../storage/QueriedTable.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import { Storage } from '../storage/Storage.js';
import type { InstalledFrond } from './InstalledFrond.js';

/** The `client({ … })` of an entity's rows: the entities are found and checked here, the engine answers the query. */
export class EntityQuery {
  constructor(
    private readonly installed: InstalledFrond,
    private readonly entity: string,
  ) {}

  /** What an engine hands out, its `client` checking the entities before it queries them. */
  over(realization: Storage): Storage {
    const client = (entities?: QueriedEntities): unknown =>
      entities ? this.query(entities, realization) : realization.client?.();

    return Object.assign(Object.create(realization) as Storage, { client });
  }

  /** The rows as a repository holds them: a query goes through the classes in front of `Storage`, or is refused by the one it would skip. */
  through(rows: Storage): Storage {
    const client = (entities?: QueriedEntities): unknown => {
      if (entities) this.refuseSkipped();

      return rows.client?.(entities);
    };

    return Object.assign(Object.create(rows) as Storage, { client });
  }

  private refuseSkipped(): void {
    const skipped = this.installed.ports
      .wrappersOf('Storage')
      .find(({ ctor }) => !this.isAnsweringQueries(ctor));
    if (!skipped) return;

    const name = nameOf(skipped);
    throw new Error(
      `client({ … }): ${name} stands in front of Storage and writes no client(), so the query would skip what it does. ` +
        `Write it there: client(entities) { return this.inner.client(entities); } lets a query pass, and is where to filter it.`,
    );
  }

  /** Whether a class writes `client` itself: the one it inherits from `Storage` only hands on. */
  private isAnsweringQueries({ prototype }: { prototype: object }): boolean {
    return 'client' in prototype && prototype.client !== Storage.prototype.client;
  }

  private query(entities: QueriedEntities, realization: Storage): unknown {
    if (!realization.query) {
      throw new Error(
        `client({ … }): ${this.entity} is in ${this.sourceOf(this.entity)}, which takes no query. Move its rows to a SQL source.`,
      );
    }
    const tables = Object.entries(entities).map(
      ([alias, schema]) => [alias, this.tableOf(schema)] as const,
    );

    return realization.query(Object.fromEntries(tables));
  }

  private tableOf(schema: SchemaView): QueriedTable {
    const {
      frond,
      assembly: { fronds },
    } = this.installed;
    const owner = fronds.find((one) =>
      one.entities.some((entity) => entity.entityClass === schema),
    );
    const name = owner?.entities.find((entity) => entity.entityClass === schema)?.name;
    if (!owner || !name) {
      throw new Error(
        `client({ … }): ${schema.name} is not an entity of this app, so it has no rows. Name the entity it is cut from.`,
      );
    }

    if (owner.name !== frond.name) {
      throw new Error(
        `client({ … }): ${schema.name} belongs to the frond '${owner.name}'. A query reads the tables of its own frond: ` +
          `call the facade of '${owner.name}'.`,
      );
    }

    const here = this.sourceOf(this.entity);
    const there = this.sourceOf(name);
    if (here !== there) {
      throw new Error(
        `client({ … }): ${this.entity} is in ${here} and ${name} in ${there}, and one query reads one source.`,
      );
    }

    return { name, schema };
  }

  private sourceOf(entity: string): string {
    return `the source '${this.installed.assembly.options.sourceOf?.(entity) ?? 'default'}'`;
  }
}
