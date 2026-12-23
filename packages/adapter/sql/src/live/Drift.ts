import type { Table } from '../table/Table.js';
import type { LiveSchema } from './LiveSchema.js';

/** A column whose declaration moved and whose table did not follow. */
export interface DriftedColumn {
  table: string;
  column: string;
  /** What the entity says now. */
  declared: string;
  /** What the table still enforces. */
  held: string;
  /** What it costs. */
  reason: string;
}

/** What a live table holds that differs from its declaration, which a migration leaves alone. */
export class Drift {
  readonly columns: readonly DriftedColumn[];

  constructor(tables: readonly Table[], private readonly live: LiveSchema) {
    this.columns = tables.flatMap((table) => this.of(table));
  }

  /** One line for a boot, and the detail under it; `undefined` when nothing drifted. */
  report(): string | undefined {
    if (this.columns.length === 0) return undefined;

    return [
      `${this.columns.length} column(s) declare one thing and the table holds another:`,
      ...this.columns.map((one) => `  ${one.table}.${one.column} — declared ${one.declared}, table keeps ${one.held}: ${one.reason}`),
    ].join('\n');
  }

  private of({ name: table, columns }: Table): DriftedColumn[] {
    return columns.flatMap(({ name: column, nullable, primary }) => {
      const live = this.live.column(table, column);
      if (!live || live.nullable === nullable) return [];
      if (nullable) {
        return [{ table, column, declared: 'optional', held: 'NOT NULL', reason: 'a write with no value for it fails at the row, not at boot' }];
      }

      return primary ? [] : [{ table, column, declared: 'required', held: 'nullable', reason: 'the facade refuses what the table would still accept' }];
    });
  }
}
