import { SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler, sql } from 'kysely';
import { Dialect } from './Dialect.js';
import type { ColumnValues } from './ColumnDefinition.js';

export class Sqlite extends Dialect {
  readonly name = 'sqlite';

  readonly packages = ['better-sqlite3'];

  readonly maxBindings = 30_000;

  override readonly rowLock = 'touch';

  override readonly referencesLaterTables = true;

  override readonly addsRequiredColumns = false;

  protected readonly parts = { adapter: SqliteAdapter, compiler: SqliteQueryCompiler, introspector: SqliteIntrospector };

  protected readonly uniqueViolation = /UNIQUE constraint failed/i;

  protected readonly contention = /SQLITE_BUSY|database is locked/i;

  protected readonly referenceViolation = /FOREIGN KEY constraint failed/i;

  /** None while the connection does not enforce them, which SQLite decides one by one. */
  protected readonly foreignKeys = sql<{ table: string; column: string; rule: string }>`
    select m.name as "table", k."from" as "column", k.on_delete as "rule"
    from sqlite_master m, pragma_foreign_key_list(m.name) k, pragma_foreign_keys e where m.type = 'table' and e.foreign_keys = 1`;

  /** A value keeps its own type, so an `integer` column already takes 1.5. */
  override retypeColumn(): undefined {
    return undefined;
  }

  protected typeFor({ type }: ColumnValues): string {
    switch (type) {
      case 'integer':
      case 'boolean':
        return 'integer';
      case 'number':
        return 'real';
      default:
        return 'text';
    }
  }
}
