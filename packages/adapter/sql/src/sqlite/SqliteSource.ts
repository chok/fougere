import type { mkdirSync } from 'node:fs';
import type { dirname } from 'node:path';
import { builtin } from '../driver/Builtin.js';
import { SqliteDialect } from 'kysely';
import type BetterSqlite from 'better-sqlite3';
import { createKyselySource, type SqlSource } from '../source/SqlSource.js';
import { dialects } from '../dialect/dialects.js';
import { Driver } from '../driver/Driver.js';
import { BootError } from '@fougere/core';
import type { SqliteSourceOptions } from './SqliteSourceOptions.js';

export interface SqliteSource extends SqlSource {
  /** The raw handle, for pragmas and synchronous exec. */
  sqlite: BetterSqlite.Database;
}

export function createSqliteSource(opts: SqliteSourceOptions = {}): SqliteSource {
  const path = opts.path ?? 'fougere.db';
  if (path !== ':memory:') {
    const fs = builtin<{ mkdirSync: typeof mkdirSync }>('node:fs', 'sqlite');
    const paths = builtin<{ dirname: typeof dirname }>('node:path', 'sqlite');
    fs.mkdirSync(paths.dirname(path), { recursive: true });
  }
  const sqlite = open(path);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  return { ...createKyselySource(new SqliteDialect({ database: sqlite }), 'sqlite', { ...opts, name: opts.name ?? path }), sqlite };
}

function open(path: string): BetterSqlite.Database {
  if ((globalThis as { Bun?: unknown }).Bun) return openOnBun(path);
  const [Database] = new Driver(dialects.sqlite).modules() as [typeof BetterSqlite];
  try {
    return new Database(path);
  } catch (error) {
    throw new BootError({ code: 'database-not-opened', subject: 'sqlite', message: unopened(error, path), filePath: path, cause: error });
  }
}

interface BunStatement { columnNames: string[] }
interface BunDatabase {
  prepare(sql: string): BunStatement;
  exec(sql: string): void;
  close(): void;
}

function openOnBun(path: string): BetterSqlite.Database {
  const { Database } = builtin<{ Database: new (path: string) => BunDatabase }>('bun:sqlite', 'sqlite');
  const database = new Database(path);

  return {
    prepare: (sql: string) => {
      const statement = database.prepare(sql);

      return Object.assign(statement, { reader: statement.columnNames.length > 0 });
    },
    exec: (sql: string) => database.exec(sql),
    pragma: (statement: string) => database.exec(`pragma ${statement}`),
    close: () => database.close(),
  } as unknown as BetterSqlite.Database;
}

function unopened(error: unknown, path: string): string {
  const code = (error as { code?: string }).code;
  const rebuild = 'Build it from its sources: cd node_modules/better-sqlite3 && npx node-gyp rebuild';
  if (code === 'MODULE_NOT_FOUND' && Driver.messageOf(error).includes('better_sqlite3.node')) {
    return `'better-sqlite3' ships no native binary for ${process.platform}-${process.arch} — its prebuilt ones cover `
      + `linux, macOS and Windows on x64 and arm64. ${rebuild}`;
  }
  if (code === 'ERR_DLOPEN_FAILED') {
    return `The native binary of 'better-sqlite3' does not load under Node ${process.version}: ${Driver.messageOf(error)}. ${rebuild}`;
  }

  return `SQLite could not open '${path}': ${Driver.messageOf(error)}`;
}
