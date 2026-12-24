import type { Dialect } from '../dialect/Dialect.js';
import { DatabaseSchema } from './DatabaseSchema.js';
import type { Column } from '../table/Column.js';
import type { Index } from '../table/Index.js';
import type { Table } from '../table/Table.js';
import { TableOrder } from '../table/TableOrder.js';

/** Something the database lacks. */
export type Addition =
  | { kind: 'createTable'; table: Table; deferred?: ReadonlySet<string> }
  | { kind: 'addColumn'; table: Table; column: Column }
  | { kind: 'addReference'; table: Table; column: Column }
  | { kind: 'createIndex'; table: Table; index: Index };

/** What a database lacks of its tables, in the order its engine takes it; nothing it holds is touched. */
export class MissingSchema {
  readonly all: readonly Addition[];

  constructor(
    private readonly tables: readonly Table[],
    private readonly dialect: Dialect,
    /** What it holds already, nothing for a new one. */
    private readonly current = new DatabaseSchema(),
    /** The indexes already there, on an engine that cannot skip one. */
    private readonly indexes: ReadonlySet<string> = new Set(),
    /** The empty tables made again, for want of taking a column. */
    private readonly remade: readonly string[] = [],
  ) {
    this.all = [...this.missingTables(), ...this.missingColumns(), ...this.missingIndexes()];
  }

  /** One statement each, since no driver here takes several. */
  statements(): string[] {
    return [...this.remade.map((table) => this.dialect.compiler.schema.dropTable(table).compile().sql), ...this.all.map((addition) => this.sqlOf(addition))];
  }

  /** The columns to add that a row cannot do without, and no default gives it. */
  unfillable(): { table: Table; column: Column }[] {
    return this.all.flatMap((addition) => (addition.kind === 'addColumn' && !addition.column.nullable && addition.column.default === undefined
      ? [{ table: addition.table, column: addition.column }] : []));
  }

  /** The tables and columns missing, as a boot says them. */
  lines(): string[] {
    return this.all.flatMap((addition) => {
      if (addition.kind === 'createTable') return [`${addition.table.name} — no table`];

      return addition.kind === 'addColumn' ? [`${addition.table.name}.${addition.column.name} — no column`] : [];
    });
  }

  private missingTables(): Addition[] {
    const tables = this.tables.filter((table) => !this.current.has(table.name));
    if (this.dialect.referencesLaterTables) return tables.map((table) => ({ kind: 'createTable', table }));
    const order = new TableOrder(tables);

    return [
      ...order.tables.map((table) => ({ kind: 'createTable' as const, table, deferred: order.deferredColumnsOf(table) })),
      ...order.deferredReferences.map((one) => ({ kind: 'addReference' as const, ...one })),
    ];
  }

  private missingColumns(): Addition[] {
    return this.tables.filter((table) => this.current.has(table.name)).flatMap((table) => table.columns
      .filter((column) => !this.current.column(table.name, column.name))
      .flatMap((column) => [
        { kind: 'addColumn' as const, table, column },
        ...(column.references && !this.dialect.readsColumnReferences ? [{ kind: 'addReference' as const, table, column }] : []),
      ]));
  }

  private missingIndexes(): Addition[] {
    return this.tables.flatMap((table) => table.indexes()
      .filter((index) => !this.indexes.has(index.name))
      .map((index) => ({ kind: 'createIndex' as const, table, index })));
  }

  private sqlOf(addition: Addition): string {
    const { dialect } = this;
    switch (addition.kind) {
      case 'createTable': return addition.table.createSQL(dialect, addition.deferred);
      case 'addColumn': return addition.table.addColumnSQL(addition.column, dialect);
      case 'addReference': return addition.table.addReferenceSQL(addition.column, dialect);
      case 'createIndex': return addition.table.createIndexSQL(addition.index, dialect);
    }
  }
}
