import type { Values } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import type { ColumnName } from './Columns.js';
import { QueriedRows } from './QueriedRows.js';

type Answering<Row> =
  | { [Field in keyof Row & string as ColumnName<Field>]: unknown }
  | { [Field in keyof Row]: unknown };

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
    new QueriedRows(schema).read((await query.execute()) as Values[]) as Row[];
}
