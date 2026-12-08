import type { SchemaView } from '@fougere/schema';
import type { QueriedEntities } from '../storage/FougereClient.js';
import type { QueriedTable } from '../storage/QueriedTable.js';
import type { Storage } from '../storage/Storage.js';
import type { Assembly } from './install.js';

/** Hands `client({ … })` to a storage: the entities are found and checked here, the engine answers the query. */
export function withQueries(assembly: Assembly, frond: string, entity: string, realization: Storage, rows: Storage): Storage {
  const raw = rows.client as (() => unknown) | undefined;

  const client = (entities?: QueriedEntities): unknown => {
    if (!entities) return raw?.call(rows);
    if (!realization.query) {
      throw new Error(`client({ … }): ${entity} is in ${sourceOf(assembly, entity)}, which takes no query. Move its rows to a SQL source.`);
    }
    const tables = Object.entries(entities).map(([alias, schema]) => [alias, tableOf(assembly, frond, entity, schema)] as const);

    return realization.query(Object.fromEntries(tables));
  };

  return Object.assign(rows, { client });
}

function tableOf(assembly: Assembly, frond: string, from: string, schema: SchemaView): QueriedTable {
  const owner = assembly.fronds.find((one) => one.entities.some((entry) => entry.entityClass === schema));
  const name = owner?.entities.find((entry) => entry.entityClass === schema)?.name;
  if (!owner || !name) {
    throw new Error(`client({ … }): ${schema.name} is not an entity of this app, so it has no rows. Name the entity it is cut from.`);
  }

  if (owner.name !== frond) {
    throw new Error(`client({ … }): ${schema.name} belongs to the frond '${owner.name}'. A query reads the tables of its own frond: `
      + `call the facade of '${owner.name}'.`);
  }

  const here = sourceOf(assembly, from);
  const there = sourceOf(assembly, name);
  if (here !== there) {
    throw new Error(`client({ … }): ${from} is in ${here} and ${name} in ${there}, and one query reads one source.`);
  }

  return { name, schema };
}

function sourceOf(assembly: Assembly, entity: string): string {
  return `the source '${assembly.options.sourceOf?.(entity) ?? 'default'}'`;
}
