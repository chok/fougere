import { SqliteDialect } from 'kysely';
import type BetterSqlite from 'better-sqlite3';
import { createKyselySource, type SqlSource } from '../source/SqlSource.js';
import { SqliteFile } from './SqliteFile.js';
import type { SqliteSourceOptions } from './SqliteSourceOptions.js';

export interface SqliteSource extends SqlSource {
  /** The raw handle, for pragmas and synchronous exec. */
  sqlite: BetterSqlite.Database;
}

export function createSqliteSource(opts: SqliteSourceOptions = {}): SqliteSource {
  const path = opts.path ?? 'fougere.db';
  const sqlite = new SqliteFile(path).open();
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  return {
    ...createKyselySource(new SqliteDialect({ database: sqlite }), 'sqlite', {
      ...opts,
      name: opts.name ?? path,
    }),
    sqlite,
  };
}
