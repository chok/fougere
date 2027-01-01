import type { Values } from '@fougere/core';
import { sql, type Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { PrimaryKey } from './PrimaryKey.js';
import type { RowMapping } from './RowMapping.js';
import { Slices } from './Slices.js';

/** "Write it, or make the one there look like this", as an engine spells it. */
export class Upsert {
  constructor(
    private readonly rows: RowMapping,
    private readonly key: PrimaryKey,
    private readonly dialect: Dialect,
  ) {}

  /** Refuses where an engine has no such statement, saying what does the same in several. */
  refuseUnsupported(method: string, instead: string): void {
    if (!this.dialect.upsert)
      throw new Error(
        `${this.rows.table.name}.${method}() is not supported on this database. ${instead}`,
      );
  }

  async one(db: Kysely<any>, data: Values, input: Values): Promise<void> {
    await this.write(
      db,
      [this.rows.toRow(data)],
      this.rows.toRow(this.rows.lifecycle.upsert(input)),
    );
  }

  /** Every row, in as few statements as their columns allow: those of one replace the same ones. */
  async all(db: Kysely<any>, inputs: readonly Values[]): Promise<number> {
    const { lifecycle } = this.rows;
    const pages = Map.groupBy(
      inputs.map((input) => lifecycle.upsert(input)),
      (data) => Object.keys(this.rows.toRow(data)).sort().join(),
    );

    for (const page of pages.values()) {
      const rows = page.map((data) => this.rows.toRow(lifecycle.create(data)));
      const updatedColumns = Object.keys(this.rows.toRow(page[0]!)).sort();
      const width = new Set(rows.flatMap((row) => Object.keys(row))).size;
      const updates = Object.fromEntries(
        updatedColumns.map((column) => [column, this.insertedValue(column)]),
      );

      for (const slice of Slices.ofRows(rows, width, this.dialect.maxBindings))
        await this.write(db, slice, updates);
    }

    return inputs.length;
  }

  /** The value a row being inserted holds in a column. */
  private insertedValue(column: string) {
    return this.dialect.upsert === 'on conflict'
      ? sql.ref(`excluded.${column}`)
      : sql`values(${sql.ref(column)})`;
  }

  private async write(db: Kysely<any>, rows: Values[], updates: Values): Promise<void> {
    const insert = db.insertInto(this.rows.table.name).values(rows);
    const key = this.key.column!;
    const updatesNothing = Object.keys(updates).length === 0;
    const statement =
      this.dialect.upsert === 'on conflict'
        ? insert.onConflict((conflict) =>
            updatesNothing
              ? conflict.column(key).doNothing()
              : conflict.column(key).doUpdateSet(updates),
          )
        : insert.onDuplicateKeyUpdate(updatesNothing ? { [key]: sql.ref(key) } : updates);

    await statement.execute();
  }
}
