import type { SchemaView } from '@fougere/schema';
import { codecsOf } from '../values.js';
import { SqlName } from '../SqlName.js';
import { Table } from '../table/Table.js';
import type { ColumnName } from './Columns.js';

type Answering<Row> = { [Field in keyof Row & string as ColumnName<Field>]: unknown } | { [Field in keyof Row]: unknown };

interface Query<Answer> {
  execute(): Promise<Answer[]>;
}

/**
 * Ends a query on a schema: its rows come back as the schema declares them, dates and booleans included.
 * Ex: `.select(['title', 'created_at']).$call(into(PostCard))`.
 *
 * Documented: [the underlying client](https://fougere.dev/docs/extending/source-adapter#use-the-underlying-client).
 */
export function into<Row>(schema: SchemaView & (abstract new (...args: never[]) => Row)) {
  return async <Answer extends Answering<Row>>(query: Query<Answer>): Promise<Row[]> =>
    rowsInto(schema, await query.execute() as Record<string, unknown>[]) as Row[];
}

/** Raw rows as the schema declares them; a field the rows do not hold is refused by name. */
export function rowsInto(schema: SchemaView, rows: readonly Record<string, unknown>[], sql = ''): Record<string, unknown>[] {
  const names = Object.keys(schema.getFields());
  const codecs = codecsOf(new Table('x', schema).columns);
  if (rows.length > 0) refuseMissing(schema, names, rows[0]!, sql);

  return rows.map((row) => Object.fromEntries(names.map((name) => {
    const column = SqlName.column(name);
    const raw = column in row ? row[column] : row[name];

    return [name, codecs.get(name)?.read(raw) ?? raw];
  })));
}

function refuseMissing(schema: SchemaView, names: string[], row: Record<string, unknown>, sql: string): void {
  const missing = names.filter((name) => !(SqlName.column(name) in row) && !(name in row));
  if (missing.length === 0) return;
  throw new Error(
    `${schema.name ?? 'the shape'} expects ${missing.map((name) => `\`${name}\``).join(', ')}, `
    + `and the query returns ${Object.keys(row).map((column) => `\`${column}\``).join(', ')}. Rename the column with \`as\`, `
    + `or remove the field.${sql ? `\n${sql.trim()}` : ''}`,
  );
}
