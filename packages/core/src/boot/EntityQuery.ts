import type { SchemaView } from '@fougere/schema';
import type { QueriedEntities } from '../storage/FougereClient.js';
import type { QueriedTable } from '../storage/QueriedTable.js';
import type { Storage } from '../storage/Storage.js';
import type { InstalledFrond } from './InstalledFrond.js';

/** The `client({ … })` of an entity's rows: the entities are found and checked here, the engine answers the query. */
export class EntityQuery {
  constructor(private readonly installed: InstalledFrond, private readonly entity: string) {}

  over(rows: Storage, realization: Storage): Storage {
    const raw = rows.client as (() => unknown) | undefined;
    const client = (entities?: QueriedEntities): unknown => (entities ? this.query(entities, realization) : raw?.call(rows));

    return Object.assign(rows, { client });
  }

  private query(entities: QueriedEntities, realization: Storage): unknown {
    if (!realization.query) {
      throw new Error(`client({ … }): ${this.entity} is in ${this.sourceOf(this.entity)}, which takes no query. Move its rows to a SQL source.`);
    }
    const tables = Object.entries(entities).map(([alias, schema]) => [alias, this.tableOf(schema)] as const);

    return realization.query(Object.fromEntries(tables));
  }

  private tableOf(schema: SchemaView): QueriedTable {
    const { frond, assembly: { fronds } } = this.installed;
    const owner = fronds.find((one) => one.entities.some((entity) => entity.entityClass === schema));
    const name = owner?.entities.find((entity) => entity.entityClass === schema)?.name;
    if (!owner || !name) {
      throw new Error(`client({ … }): ${schema.name} is not an entity of this app, so it has no rows. Name the entity it is cut from.`);
    }

    if (owner.name !== frond.name) {
      throw new Error(`client({ … }): ${schema.name} belongs to the frond '${owner.name}'. A query reads the tables of its own frond: `
        + `call the facade of '${owner.name}'.`);
    }

    const here = this.sourceOf(this.entity);
    const there = this.sourceOf(name);
    if (here !== there) {
      throw new Error(`client({ … }): ${this.entity} is in ${here} and ${name} in ${there}, and one query reads one source.`);
    }

    return { name, schema };
  }

  private sourceOf(entity: string): string {
    return `the source '${this.installed.assembly.options.sourceOf?.(entity) ?? 'default'}'`;
  }
}
