import type { Table } from '../table/Table.js';
import type { DatabaseSchema } from './DatabaseSchema.js';

/** A column whose declaration moved and whose table did not follow. */
export interface DriftedColumn {
  table: string;
  column: string;
  /** What the entity says now. */
  declared: string;
  /** What the table still enforces. */
  actual: string;
  /** What it costs. */
  reason: string;
}

/** What a live table holds that differs from its declaration, which a migration leaves alone. */
export class Drift {
  readonly columns: readonly DriftedColumn[];

  constructor(
    tables: readonly Table[],
    private readonly current: DatabaseSchema,
  ) {
    this.columns = tables.flatMap((table) => this.columnsOf(table));
  }

  /** One line for a boot, and the detail under it; `undefined` when nothing drifted. */
  report(): string | undefined {
    if (this.columns.length === 0) return undefined;

    return [
      `${this.columns.length} column(s) declare one thing and the table holds another:`,
      ...this.columns.map(
        (one) =>
          `  ${one.table}.${one.column} — declared ${one.declared}, table keeps ${one.actual}: ${one.reason}`,
      ),
    ].join('\n');
  }

  private columnsOf({ name: table, columns }: Table): DriftedColumn[] {
    return columns.flatMap(({ name: column, nullable, primary }) => {
      const current = this.current.column(table, column);
      if (!current || current.nullable === nullable) return [];
      if (nullable) {
        return [
          {
            table,
            column,
            declared: 'optional',
            actual: 'NOT NULL',
            reason: 'a write with no value for it fails at the row, not at boot',
          },
        ];
      }

      return primary
        ? []
        : [
            {
              table,
              column,
              declared: 'required',
              actual: 'nullable',
              reason: 'the facade refuses what the table would still accept',
            },
          ];
    });
  }
}
