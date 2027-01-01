import type { mkdirSync } from 'node:fs';
import type { dirname } from 'node:path';
import type BetterSqlite from 'better-sqlite3';
import { BootError } from '@fougere/core';
import { dialects } from '../dialect/dialects.js';
import { builtin } from '../driver/Builtin.js';
import { Driver } from '../driver/Driver.js';

interface BunStatement {
  columnNames: string[];
}
interface BunDatabase {
  prepare(sql: string): BunStatement;
  exec(sql: string): void;
  close(): void;
}

/** The file of a SQLite database, or `:memory:`. */
export class SqliteFile {
  constructor(private readonly path: string) {}

  open(): BetterSqlite.Database {
    this.createDirectory();

    return (globalThis as { Bun?: unknown }).Bun ? this.openOnBun() : this.openOnNode();
  }

  private createDirectory(): void {
    if (this.path === ':memory:') return;
    const fs = builtin<{ mkdirSync: typeof mkdirSync }>('node:fs', 'sqlite');
    const paths = builtin<{ dirname: typeof dirname }>('node:path', 'sqlite');
    fs.mkdirSync(paths.dirname(this.path), { recursive: true });
  }

  private openOnNode(): BetterSqlite.Database {
    const [Database] = new Driver(dialects.sqlite).modules() as [typeof BetterSqlite];
    try {
      return new Database(this.path);
    } catch (cause) {
      throw new BootError({
        code: 'database-not-opened',
        subject: 'sqlite',
        message: this.whyNotOpened(cause),
        filePath: this.path,
        cause,
      });
    }
  }

  /** Bun's own engine, under the words Kysely asks of better-sqlite3, whose binding crashes it. */
  private openOnBun(): BetterSqlite.Database {
    const { Database } = builtin<{ Database: new (path: string) => BunDatabase }>(
      'bun:sqlite',
      'sqlite',
    );
    const database = new Database(this.path);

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

  private whyNotOpened(error: unknown): string {
    const { code } = error as { code?: string };
    const rebuild =
      'Build it from its sources: cd node_modules/better-sqlite3 && npx node-gyp rebuild';
    if (
      code === 'MODULE_NOT_FOUND' &&
      Driver.messageOf(error).includes('better_sqlite3.node')
    ) {
      return (
        `'better-sqlite3' ships no native binary for ${process.platform}-${process.arch} — its prebuilt ones cover ` +
        `linux, macOS and Windows on x64 and arm64. ${rebuild}`
      );
    }
    if (code === 'ERR_DLOPEN_FAILED') {
      return `The native binary of 'better-sqlite3' does not load under Node ${process.version}: ${Driver.messageOf(error)}. ${rebuild}`;
    }

    return `SQLite could not open '${this.path}': ${Driver.messageOf(error)}`;
  }
}
