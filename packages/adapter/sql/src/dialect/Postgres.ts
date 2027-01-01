import {
  PostgresAdapter,
  PostgresDialect,
  PostgresIntrospector,
  PostgresQueryCompiler,
  sql,
} from 'kysely';
import { Server } from './Server.js';
import type { ColumnValues } from './ColumnDefinition.js';

export class Postgres extends Server {
  readonly name = 'pg';

  readonly packages = ['pg'];

  readonly maxBindings = 60_000;

  override readonly updatesFromValues = true;

  protected readonly parts = {
    adapter: PostgresAdapter,
    compiler: PostgresQueryCompiler,
    introspector: PostgresIntrospector,
  };

  protected readonly uniqueViolation = /23505/;

  protected readonly contention = /\b40P01\b|\b40001\b/;

  protected readonly referenceViolation = /23503|23001/;

  protected readonly foreignKeys = sql<{ table: string; column: string; rule: string }>`
    select r.relname as "table", a.attname as "column", case c.confdeltype when 'c' then 'cascade' when 'n' then 'set null' else 'restrict' end as "rule"
    from pg_constraint c join pg_class r on r.oid = c.conrelid join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and cardinality(c.conkey) = 1`;

  protected readonly indexColumns = sql<{
    table: string;
    name: string;
    column: string | null;
    uniqueness: unknown;
  }>`
    select t.relname as "table", x.relname as "name", a.attname as "column", i.indisunique::int as "uniqueness"
    from pg_index i join pg_class t on t.oid = i.indrelid join pg_class x on x.oid = i.indexrelid
    join pg_namespace n on n.oid = t.relnamespace cross join lateral unnest(i.indkey) with ordinality as k(attnum, position)
    join pg_attribute a on a.attrelid = t.oid and a.attnum = k.attnum and k.position <= i.indnkeyatts
    where n.nspname = current_schema() and i.indpred is null and i.indexprs is null order by t.relname, x.relname, k.position`;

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
