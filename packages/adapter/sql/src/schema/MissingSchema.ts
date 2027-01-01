import type { Dialect } from '../dialect/Dialect.js';
import { DatabaseSchema } from './DatabaseSchema.js';
import type { Column } from '../table/Column.js';
import type { Index } from '../dialect/Index.js';
import type { Table } from '../table/Table.js';
import { TableOrder } from '../table/TableOrder.js';

/** Something the database lacks. */
export type Addition =
  | { kind: 'createTable'; table: Table; deferred?: ReadonlySet<string> }
  | { kind: 'addColumn'; table: Table; column: Column }
  | { kind: 'addReference'; table: Table; column: Column }
  | { kind: 'boundText'; table: Table; column: Column }
  | { kind: 'createIndex'; table: Table; index: Index };

/** What a database lacks of its tables, in the order its engine takes it; nothing it holds is touched. */
export class MissingSchema {
  readonly all: readonly Addition[];

  constructor(
    private readonly tables: readonly Table[],
    private readonly dialect: Dialect,
    /** What it holds already, nothing for a new one. */
    private readonly current = new DatabaseSchema(),
    /** The empty tables made again, for want of taking a column. */
    private readonly remade: readonly string[] = [],
  ) {
    this.all = [
      ...this.missingTables(),
      ...this.missingColumns(),
      ...this.longTexts(),
      ...this.missingIndexes(),
    ];
  }

  /** One statement each, since no driver here takes several. */
  statements(): string[] {
    return [
      ...this.remade.map(
        (table) => this.dialect.compiler.schema.dropTable(table).compile().sql,
      ),
      ...this.all.map((addition) => this.sqlOf(addition)),
    ];
  }

  /** The columns to add that a row cannot do without, and no default gives it. */
  unfillable(): { table: Table; column: Column }[] {
    return this.all.flatMap((addition) =>
      addition.kind === 'addColumn' &&
      !addition.column.nullable &&
      addition.column.default === undefined
        ? [{ table: addition.table, column: addition.column }]
        : [],
    );
  }

  /** The unique indexes to create over columns that hold rows already, which may contradict them. */
  contradictable(): { table: Table; index: Index }[] {
    return this.all.flatMap((addition) =>
      addition.kind === 'createIndex' &&
      addition.index.unique &&
      addition.index.columns.every((column) =>
        this.current.column(addition.table.name, column),
      )
        ? [{ table: addition.table, index: addition.index }]
        : [],
    );
  }

  /** The texts to shorten that this engine leaves alone while something else reads them, and why. */
  unshortenable(): { table: Table; column: Column; reason: string }[] {
    return this.all.flatMap((addition) => {
      const reason =
        addition.kind === 'boundText'
          ? this.dialect.widenRefusal(
              addition.column.default !== undefined ||
                addition.column.bounds !== undefined,
            )
          : undefined;

      return addition.kind === 'boundText' && reason
        ? [{ table: addition.table, column: addition.column, reason }]
        : [];
    });
  }

  /** The texts a new index is about to bound, and how long each may be from then on. */
  bounded(): { table: Table; column: Column; length: number }[] {
    return this.all.flatMap((addition) =>
      addition.kind === 'boundText'
        ? [
            {
              table: addition.table,
              column: addition.column,
              length: Number(
                /\((\d+)\)/.exec(
                  addition.table.typeOf(addition.column, this.dialect),
                )?.[1] ?? Infinity,
              ),
            },
          ]
        : [],
    );
  }

  /** The tables and columns missing, and what is not unique yet, as a boot says them; an index only makes a read faster. */
  lines(): string[] {
    return this.all.flatMap((addition) => {
      if (addition.kind === 'createTable') return [`${addition.table.name} — no table`];
      if (addition.kind === 'createIndex') {
        const { table, columns, unique } = addition.index;

        return unique && columns.every((column) => this.current.column(table, column))
          ? [`${table}.${columns.join(' + ')} — not unique`]
          : [];
      }

      return addition.kind === 'addColumn'
        ? [`${addition.table.name}.${addition.column.name} — no column`]
        : [];
    });
  }

  private missingTables(): Addition[] {
    const tables = this.tables.filter((table) => !this.current.has(table.name));
    if (this.dialect.referencesLaterTables)
      return tables.map((table) => ({ kind: 'createTable', table }));
    const order = new TableOrder(tables);

    return [
      ...order.tables.map((table) => ({
        kind: 'createTable' as const,
        table,
        deferred: order.deferredColumnsOf(table),
      })),
      ...order.deferredReferences.map((one) => ({
        kind: 'addReference' as const,
        ...one,
      })),
    ];
  }

  private missingColumns(): Addition[] {
    return this.tables
      .filter((table) => this.current.has(table.name))
      .flatMap((table) =>
        table.columns
          .filter((column) => !this.current.column(table.name, column.name))
          .flatMap((column) => [
            { kind: 'addColumn' as const, table, column },
            ...(column.references && !this.dialect.readsColumnReferences
              ? [{ kind: 'addReference' as const, table, column }]
              : []),
          ]),
      );
  }

  /** The columns a new index is about to read, which hold a text longer than one may be. */
  private longTexts(): Addition[] {
    const asked = this.missingIndexes().flatMap(({ index }) =>
      index.columns.map((column) => `${index.table}.${column}`),
    );

    return this.tables.flatMap((table) =>
      table.columns
        .filter(
          ({ name }) =>
            asked.includes(`${table.name}.${name}`) &&
            this.current.isLongText(table.name, name),
        )
        .map((column) => ({ kind: 'boundText' as const, table, column })),
    );
  }

  private missingIndexes(): Extract<Addition, { kind: 'createIndex' }>[] {
    return this.tables.flatMap((table) =>
      table
        .indexes()
        .filter((index) => !this.current.answers(index))
        .map((index) => ({ kind: 'createIndex' as const, table, index })),
    );
  }

  private sqlOf(addition: Addition): string {
    const { dialect } = this;
    switch (addition.kind) {
      case 'createTable':
        return addition.table.createSQL(dialect, addition.deferred);
      case 'addColumn':
        return addition.table.addColumnSQL(addition.column, dialect);
      case 'addReference':
        return addition.table.addReferenceSQL(addition.column, dialect);
      case 'boundText':
        return dialect.retypeColumn(addition.table.name, addition.column, true)!;
      case 'createIndex':
        return addition.table.createIndexSQL(addition.index, dialect);
    }
  }
}
