import type { Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';

/** The database a storage runs on, and what it calls the tables of other entities. */
export interface StorageHost {
  db: Kysely<any>;
  dialect: Dialect;
  /** Whether it opens a transaction; D1 has none. */
  transacts: boolean;
  tableName(entity: string): string;
}
