import type { Kysely } from 'kysely';
import type { Table } from '../table/Table.js';

export interface LiveColumn {
  /** The type, as the engine names it. */
  type: string;
  nullable: boolean;
}

/** The tables a database holds now, read from the engine. */
export class LiveSchema {
  constructor(private readonly tables: ReadonlyMap<string, ReadonlyMap<string, LiveColumn>> = new Map()) {}

  static async read(db: Kysely<any>): Promise<LiveSchema> {
    const tables = (await db.introspection.getTables()).filter((table) => !table.isView);

    return new LiveSchema(new Map(tables.map(({ name, columns }) =>
      [name, new Map(columns.map((column) => [column.name, { type: column.dataType, nullable: column.isNullable }]))])));
  }

  has(table: string): boolean {
    return this.tables.has(table);
  }

  column(table: string, column: string): LiveColumn | undefined {
    return this.tables.get(table)?.get(column);
  }

  columnsOf(table: string): string[] {
    return [...this.tables.get(table)?.keys() ?? []];
  }

  /** The columns a table keeps that no field declares while it gains others: a rename nobody stated looks like this. */
  undeclaredBy(table: Table): { columns: string[]; added: string[] } | undefined {
    if (!this.has(table.name)) return undefined;
    const live = this.columnsOf(table.name);
    const declared = table.columns.map((column) => column.name);
    const columns = live.filter((name) => !declared.includes(name));
    const added = declared.filter((name) => !live.includes(name));

    return columns.length > 0 && added.length > 0 ? { columns, added } : undefined;
  }
}
