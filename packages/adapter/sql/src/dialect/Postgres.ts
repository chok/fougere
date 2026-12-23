import { PostgresAdapter, PostgresDialect, PostgresIntrospector, PostgresQueryCompiler } from 'kysely';
import { Server } from './Server.js';
import type { ColumnValues } from './ColumnDefinition.js';

export class Postgres extends Server {
  readonly name = 'pg';

  readonly packages = ['pg'];

  readonly maxBindings = 60_000;

  override readonly updatesFromValues = true;

  protected readonly parts = { adapter: PostgresAdapter, compiler: PostgresQueryCompiler, introspector: PostgresIntrospector };

  protected readonly uniqueViolation = /23505/;

  protected readonly contention = /\b40P01\b|\b40001\b/;

  protected connect(url: string, [pg]: any[]): PostgresDialect {
    return new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) });
  }

  protected typeFor({ type, uuid }: ColumnValues): string {
    if (uuid) return 'uuid';
    switch (type) {
      case 'integer':
        return 'integer';
      case 'number':
        return 'double precision';
      case 'boolean':
        return 'boolean';
      case 'date':
        return 'timestamptz';
      case 'object':
      case 'array':
        return 'jsonb';
      default:
        return 'text';
    }
  }
}
