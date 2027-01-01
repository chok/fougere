import type { Kysely } from 'kysely';
import type { PrimaryKey } from './PrimaryKey.js';
import type { RowMapping } from './RowMapping.js';

type Row = Record<string, unknown>;

/** Writes a row only if it is still what was read, and reads it again otherwise: for an engine with no transaction to hold it in. */
export class RowSwap {
  private static readonly ATTEMPTS = 10;

  constructor(
    private readonly rows: RowMapping,
    private readonly key: PrimaryKey,
  ) {}

  async run(
    db: Kysely<any>,
    id: string,
    patchOf: (data: Row) => Promise<Row>,
  ): Promise<Row | 'missing' | 'contended'> {
    for (let attempt = 0; attempt < RowSwap.ATTEMPTS; attempt++) {
      const row = (await this.key
        .where(db.selectFrom(this.rows.table.name).selectAll() as any, id)
        .executeTakeFirst()) as Row | undefined;
      if (!row) return 'missing';

      const data = this.rows.fromRow(row);
      const patch = await patchOf(data);
      if (Object.keys(patch).length === 0) return data;

      const written = await this.write(db, id, row, patch);
      if (written) return this.rows.fromRow(written);
    }

    return 'contended';
  }

  private write(
    db: Kysely<any>,
    id: string,
    row: Row,
    patch: Row,
  ): Promise<Row | undefined> {
    const update = this.key.where(
      db.updateTable(this.rows.table.name).set(patch) as any,
      id,
    ) as any;
    const unchanged = Object.entries(row).reduce(
      (query, [column, value]) => query.where(column, 'is', value),
      update,
    );

    return unchanged.returningAll().executeTakeFirst() as Promise<Row | undefined>;
  }
}
