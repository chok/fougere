import type { Values } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import { SqlName } from '../SqlName.js';
import { Table } from '../table/Table.js';
import { ValueCodec } from '../ValueCodec.js';

/** The rows a query of your own answers, read as a schema declares them: dates and booleans included. */
export class QueriedRows {
  private readonly names: readonly string[];

  private readonly codecs: ReadonlyMap<string, ValueCodec>;

  /** `sql` is quoted by a refusal, when it is known. */
  constructor(
    private readonly schema: SchemaView,
    private readonly sql = '',
  ) {
    this.names = Object.keys(schema.getFields());
    this.codecs = ValueCodec.byField(new Table('x', schema).columns);
  }

  /** A field the rows do not hold is refused by name. */
  read(rows: readonly Values[]): Values[] {
    if (rows[0]) this.refuseMissing(rows[0]);

    return rows.map((row) =>
      Object.fromEntries(this.names.map((name) => [name, this.valueIn(row, name)])),
    );
  }

  private valueIn(row: Values, name: string): unknown {
    const column = SqlName.column(name);
    const raw = column in row ? row[column] : row[name];

    return this.codecs.get(name)?.read(raw) ?? raw;
  }

  private refuseMissing(row: Values): void {
    const missing = this.names.filter(
      (name) => !(SqlName.column(name) in row) && !(name in row),
    );
    if (missing.length === 0) return;

    const quoted = (names: readonly string[]) =>
      names.map((name) => `\`${name}\``).join(', ');
    throw new Error(
      `${this.schema.name ?? 'the shape'} expects ${quoted(missing)}, and the query returns ${quoted(Object.keys(row))}. ` +
        `Rename the column with \`as\`, or remove the field.${this.sql ? `\n${this.sql.trim()}` : ''}`,
    );
  }
}
