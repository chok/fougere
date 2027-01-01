import type { Column } from './Column.js';
import type { Table } from './Table.js';

/** Tables in the order that creates a `ref()`'s target before the table pointing at it. */
export class TableOrder {
  readonly tables: Table[] = [];

  /** The foreign keys to add once every table exists: in a cycle, one target comes last. */
  readonly deferredReferences: { table: Table; column: Column }[] = [];

  constructor(tables: readonly Table[]) {
    const names = new Set(tables.map((table) => table.name));
    const waiting = new Map(
      tables.map((table) => [
        table,
        new Set(TableOrder.targetsOf(table).filter((target) => names.has(target))),
      ]),
    );

    while (waiting.size > 0) {
      const ready = [...waiting].find(([, targets]) => targets.size === 0)?.[0];
      if (ready) this.place(ready, waiting);
      else this.breakCycle(waiting);
    }
  }

  /** The columns of a table whose foreign key is added later. */
  deferredColumnsOf(table: Table): ReadonlySet<string> {
    return new Set(
      this.deferredReferences
        .filter((one) => one.table === table)
        .map(({ column }) => column.name),
    );
  }

  private static targetsOf({ name, columns }: Table): string[] {
    return columns.flatMap(({ references }) =>
      references && references.table !== name ? [references.table] : [],
    );
  }

  private place(table: Table, waiting: Map<Table, Set<string>>): void {
    this.tables.push(table);
    waiting.delete(table);
    for (const targets of waiting.values()) targets.delete(table.name);
  }

  private breakCycle(waiting: Map<Table, Set<string>>): void {
    const [table, targets] = [...waiting][0]!;
    const [target] = targets;
    this.deferredReferences.push(
      ...table.columns
        .filter(({ references }) => references?.table === target)
        .map((column) => ({ table, column })),
    );
    targets.delete(target!);
  }
}
