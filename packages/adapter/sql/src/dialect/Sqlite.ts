import { SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler } from 'kysely';
import { Dialect } from './Dialect.js';
import type { ColumnValues } from './ColumnDefinition.js';

export class Sqlite extends Dialect {
  readonly name = 'sqlite';

  readonly packages = ['better-sqlite3'];

  readonly maxBindings = 30_000;

  override readonly rowLock = 'touch';

  override readonly referencesLaterTables = true;

  protected readonly parts = { adapter: SqliteAdapter, compiler: SqliteQueryCompiler, introspector: SqliteIntrospector };

  protected readonly uniqueViolation = /UNIQUE constraint failed/i;

  protected readonly contention = /SQLITE_BUSY|database is locked/i;

  /** A value keeps its own type, so an `integer` column already takes 1.5. */
  override widenColumn(): undefined {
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
