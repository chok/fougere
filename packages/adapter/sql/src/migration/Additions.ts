import type { Dialect } from '../dialect/Dialect.js';
import { LiveSchema } from '../live/LiveSchema.js';
import type { Column } from '../table/Column.js';
import type { Index } from '../table/Index.js';
import type { Table } from '../table/Table.js';
import { TableOrder } from '../table/TableOrder.js';

/** Something the database lacks. */
export type Addition =
  | { kind: 'createTable'; table: Table; later?: ReadonlySet<string> }
  | { kind: 'addColumn'; table: Table; column: Column }
  | { kind: 'addReference'; table: Table; column: Column }
  | { kind: 'createIndex'; table: Table; index: Index };

/** What a database lacks of its tables, in the order its engine takes it; nothing it holds is touched. */
export class Additions {
  readonly all: readonly Addition[];

  constructor(
    private readonly tables: readonly Table[],
    private readonly dialect: Dialect,
    /** What it holds already, nothing for a new one. */
    private readonly live = new LiveSchema(),
    /** The indexes already there, on an engine that cannot skip one. */
    private readonly indexes: ReadonlySet<string> = new Set(),
  ) {
    this.all = [...this.newTables(), ...this.newColumns(), ...this.newIndexes()];
  }

  /** One statement each, since no driver here takes several. */
  statements(): string[] {
    return this.all.map((addition) => this.sqlOf(addition));
  }

  /** The tables and columns missing, as a boot says them. */
  lines(): string[] {
    return this.all.flatMap((addition) => {
      if (addition.kind === 'createTable') return [`${addition.table.name} — no table`];

      return addition.kind === 'addColumn' ? [`${addition.table.name}.${addition.column.name} — no column`] : [];
    });
  }

  private newTables(): Addition[] {
    const tables = this.tables.filter((table) => !this.live.has(table.name));
    if (this.dialect.referencesLaterTables) return tables.map((table) => ({ kind: 'createTable', table }));
    const order = new TableOrder(tables);

    return [
      ...order.tables.map((table) => ({ kind: 'createTable' as const, table, later: order.laterColumnsOf(table) })),
      ...order.later.map((one) => ({ kind: 'addReference' as const, ...one })),
    ];
  }

  private newColumns(): Addition[] {
    return this.tables.filter((table) => this.live.has(table.name)).flatMap((table) => table.columns
      .filter((column) => !this.live.column(table.name, column.name))
      .map((column) => ({ kind: 'addColumn' as const, table, column })));
  }

  private newIndexes(): Addition[] {
    return this.tables.flatMap((table) => table.indexes()
      .filter((index) => !this.indexes.has(index.name))
      .map((index) => ({ kind: 'createIndex' as const, table, index })));
  }

  private sqlOf(addition: Addition): string {
    const { dialect } = this;
    switch (addition.kind) {
      case 'createTable': return addition.table.createSQL(dialect, addition.later);
      case 'addColumn': return addition.table.addColumnSQL(addition.column, dialect);
      case 'addReference': return addition.table.addReferenceSQL(addition.column, dialect);
      case 'createIndex': return addition.table.createIndexSQL(addition.index, dialect);
    }
  }
}
