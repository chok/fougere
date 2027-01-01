import type { Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { Index } from '../dialect/Index.js';
import type { Table } from '../table/Table.js';

export interface DatabaseColumn {
  /** The type, as the engine names it. */
  type: string;
  nullable: boolean;
}

/** What reaches the rows of its tables, read from the engine. */
interface Keys {
  indexes: readonly Index[];
  /** The texts too long to be in an index, `users.email`, on an engine that bounds one. */
  longTexts: ReadonlySet<string>;
}

/** The tables a database holds now, and their indexes, read from the engine. */
export class DatabaseSchema {
  constructor(
    private readonly tables: ReadonlyMap<
      string,
      ReadonlyMap<string, DatabaseColumn>
    > = new Map(),
    private readonly keys: Keys = { indexes: [], longTexts: new Set() },
  ) {}

  static async read(db: Kysely<any>, dialect: Dialect): Promise<DatabaseSchema> {
    const tables = (await db.introspection.getTables()).filter((table) => !table.isView);

    return new DatabaseSchema(
      new Map(
        tables.map(({ name, columns }) => [
          name,
          new Map(
            columns.map((column) => [
              column.name,
              { type: column.dataType, nullable: column.isNullable },
            ]),
          ),
        ]),
      ),
      tables.length === 0
        ? undefined
        : {
            indexes: await dialect.indexesOf(db),
            longTexts: await dialect.longTextsOf(db),
          },
    );
  }

  has(table: string): boolean {
    return this.tables.has(table);
  }

  without(names: readonly string[]): DatabaseSchema {
    return new DatabaseSchema(
      new Map([...this.tables].filter(([name]) => !names.includes(name))),
      this.keys,
    );
  }

  column(table: string, column: string): DatabaseColumn | undefined {
    return this.tables.get(table)?.get(column);
  }

  /** Whether it reaches these columns so already, under whatever name. */
  answers(index: Index): boolean {
    return (
      this.has(index.table) &&
      this.keys.indexes.some((other) => index.isAnsweredBy(other))
    );
  }

  isLongText(table: string, column: string): boolean {
    return this.keys.longTexts.has(`${table}.${column}`);
  }

  columnsOf(table: string): string[] {
    return [...(this.tables.get(table)?.keys() ?? [])];
  }

  /** The columns a table keeps that no field declares while it gains others: a rename nobody stated looks like this. */
  undeclaredColumns(table: Table): { columns: string[]; added: string[] } | undefined {
    if (!this.has(table.name)) return undefined;
    const columnNames = this.columnsOf(table.name);
    const declared = table.columns.map((column) => column.name);
    const columns = columnNames.filter((name) => !declared.includes(name));
    const added = declared.filter((name) => !columnNames.includes(name));

    return columns.length > 0 && added.length > 0 ? { columns, added } : undefined;
  }
}
