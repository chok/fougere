import type { Source } from '@fougere/core';
import { Kysely, type Dialect as KyselyDialect } from 'kysely';
import type { SqlStorage } from '../crud/SqlStorage.js';
import { Database } from '../database/Database.js';
import type { DialectName } from '../dialect/DialectName.js';
import { dialects } from '../dialect/dialects.js';
import { QueryLog } from '../query/QuerySink.js';
import type { SqlSourceOptions } from './SqlSourceOptions.js';

type Storages = (...asked: Parameters<Source['storageFactory']>) => SqlStorage;

/** A `Source` realized by SQL. */
export interface SqlSource extends Source {
  /** What reads its schema and what writes it. */
  database: Database;
  /** The Kysely instance, for what precedes any entity. */
  db: Kysely<any>;
  storageFactory: Storages;
  migrate: NonNullable<Source['migrate']>;
  pending: NonNullable<Source['pending']>;
  close: NonNullable<Source['close']>;
  /** Run `fn` inside one transaction of this engine, with a storage factory bound to it. */
  transacted<R>(fn: (storageFactory: Storages) => Promise<R>): Promise<R>;
}

/** Wrap any Kysely dialect, `engine` naming the SQL it speaks. */
export function createKyselySource(
  dialect: KyselyDialect,
  engine: DialectName,
  { name = engine, tableName, transacts }: SqlSourceOptions = {},
): SqlSource {
  const db = new Kysely<any>({ dialect, log: new QueryLog(name).tell });
  const database = new Database(db, dialects[engine], tableName, transacts);
  const storagesOn =
    (connection: Kysely<any>): Storages =>
    (entity, entityName) =>
      database.storageOf(entity, entityName, connection);

  return {
    name,
    database,
    db,
    enforces: ['unique', 'relation'],
    references: (view) => database.references(view),
    storageFactory: storagesOn(db),
    pending: (view) => database.pending(view),
    migrate: async (view) => {
      await database.migrate(view);

      return (await database.drift(view)).report();
    },
    transacted: (fn) =>
      db.transaction().execute((transaction) => fn(storagesOn(transaction))),
    close: () => db.destroy(),
  };
}
