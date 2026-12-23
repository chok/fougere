import type { Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';

/** The database a storage runs on, and what it calls the tables of other entities. */
export interface StorageHost {
  db: Kysely<any>;
  dialect: Dialect;
  tableName(entity: string): string;
}
