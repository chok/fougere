import { applyCreate, applyUpdate } from '@fougere/schema';
import { sql, type Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { PrimaryKey } from './PrimaryKey.js';
import type { RowMapping } from './RowMapping.js';
import { Slices } from './Slices.js';

type Values = Record<string, unknown>;

/** "Write it, or make the one there look like this", as an engine spells it. */
export class Upsert {
  constructor(private readonly rows: RowMapping, private readonly key: PrimaryKey, private readonly dialect: Dialect) {}

  /** Refuses where an engine has no such statement, saying what does the same in several. */
  refuseUnsupported(gesture: string, instead: string): void {
    if (!this.dialect.upsert) throw new Error(`${this.rows.table.name}.${gesture}() is not supported on this database. ${instead}`);
  }

  async one(db: Kysely<any>, data: Values, input: Values): Promise<void> {
    await this.write(db, [this.rows.toRow(data)], this.rows.toRow(applyUpdate(this.rows.fields, input)));
  }

  /** Every row, in as few statements as their columns allow: those of one replace the same ones. */
  async all(db: Kysely<any>, inputs: readonly Values[]): Promise<number> {
    const { fields } = this.rows;
    const pages = Map.groupBy(inputs.map((input) => applyUpdate(fields, input)), (written) => Object.keys(this.rows.toRow(written)).sort().join());

    for (const page of pages.values()) {
      const rows = page.map((written) => this.rows.toRow(applyCreate(fields, written)));
      const replaced = Object.keys(this.rows.toRow(page[0]!)).sort();
      const width = new Set(rows.flatMap((row) => Object.keys(row))).size;
      const incoming = Object.fromEntries(replaced.map((column) => [column, this.incoming(column)]));

      for (const slice of Slices.ofRows(rows, width, this.dialect.maxBindings)) await this.write(db, slice, incoming);
    }

    return inputs.length;
  }

  /** The value a row being inserted holds in a column. */
  private incoming(column: string) {
    return this.dialect.upsert === 'on conflict' ? sql.ref(`excluded.${column}`) : sql`values(${sql.ref(column)})`;
  }

  private async write(db: Kysely<any>, rows: Values[], replaced: Values): Promise<void> {
    const insert = db.insertInto(this.rows.table.name).values(rows);
    const { columns } = this.key;
    const keepsAll = Object.keys(replaced).length === 0;
    const written = this.dialect.upsert === 'on conflict'
      ? insert.onConflict((there) => (keepsAll ? there.columns(columns).doNothing() : there.columns(columns).doUpdateSet(replaced)))
      : insert.onDuplicateKeyUpdate(keepsAll ? { [columns[0]!]: sql.ref(columns[0]!) } : replaced);

    await written.execute();
  }
}
