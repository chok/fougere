import { sql, type Kysely } from 'kysely';
import type { PrimaryKey } from './PrimaryKey.js';
import type { RowMapping } from './RowMapping.js';

type Row = Record<string, unknown>;

/** Several rows changed by one statement, on an engine that reads them from `values`. */
export class UpdateFromValues {
  /** The type of each column of the live table, read once: a value has none of its own there. */
  private types: Promise<ReadonlyMap<string, string>> | undefined;

  constructor(
    private readonly rows: RowMapping,
    private readonly key: PrimaryKey,
  ) {}

  /** Whether every row writes the same columns, and there are several of them. */
  supports(patches: ReadonlyMap<string, Row>): boolean {
    const [first, ...others] = [...patches.values()].map((row) =>
      Object.keys(row).sort().join(),
    );

    return (
      others.length > 0 && first !== '' && others.every((columns) => columns === first)
    );
  }

  /** Writes them, and answers each as it now is. */
  async run(db: Kysely<any>, patches: ReadonlyMap<string, Row>): Promise<Row[]> {
    const { name } = this.rows.table;
    const key = this.key.column;
    const columns = Object.keys([...patches.values()][0]!);
    const names = [key!, ...columns];
    const types = await (this.types ??= this.readTypes(db));
    const cast = (column: string, value: unknown) =>
      sql`${value}::${sql.raw(types.get(column) ?? 'text')}`;
    const values = [...patches].map(
      ([id, row]) =>
        sql`(${sql.join(names.map((column) => cast(column, column === key ? this.rows.filterValue(this.key.field!, id) : row[column])))})`,
    );

    const { rows } = await sql<Row>`
      update ${sql.table(name)} as "t"
      set ${sql.join(columns.map((column) => sql`${sql.ref(column)} = ${sql.ref(`v.${column}`)}`))}
      from (values ${sql.join(values)}) as "v" (${sql.join(names.map((column) => sql.ref(column)))})
      where ${sql.ref(`t.${key}`)} = ${sql.ref(`v.${key}`)}
      returning "t".*`.execute(db);

    return rows;
  }

  private async readTypes(db: Kysely<any>): Promise<ReadonlyMap<string, string>> {
    const { rows } = await sql<{ name: string; type: string }>`
      select a.attname as name, format_type(a.atttypid, a.atttypmod) as type
      from pg_attribute a
      where a.attrelid = to_regclass(${sql.lit(`"${this.rows.table.name}"`)}) and a.attnum > 0 and not a.attisdropped`.execute(
      db,
    );

    return new Map(rows.map((row) => [row.name, row.type]));
  }
}
