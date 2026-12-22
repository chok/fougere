import { sql, type Kysely, type RawBuilder } from 'kysely';
import { resolveDialect } from '../dialect/Dialect.js';
import type { DialectName } from '../dialect/DialectName.js';

const NAMES: Partial<Record<DialectName, RawBuilder<{ name: string }>>> = {
  mysql: sql`select distinct index_name as name from information_schema.statistics where table_schema = database()`,
  mssql: sql`select name from sys.indexes where name is not null`,
};

/** The indexes already there, on an engine that cannot be told to skip one that exists. */
export async function actualIndexes(db: Kysely<any>, dialect: DialectName): Promise<Set<string>> {
  if (resolveDialect(dialect).skipsExistingIndex) return new Set();
  const { rows } = await NAMES[dialect]!.execute(db);

  return new Set(rows.map((row) => row.name));
}
