import type { SetDiff } from '@fougere/schema';
import type { Dialect } from '../dialect/Dialect.js';
import type { LiveSchema } from '../live/LiveSchema.js';
import { SqlName } from '../SqlName.js';
import type { Column } from '../table/Column.js';
import type { Tables } from '../table/Tables.js';
import { EntityStep } from './EntityStep.js';
import type { Refusal } from './Refusal.js';
import type { StepChange } from './StepChange.js';

interface Planned {
  /** What the database holds, whose changes already made are left out. */
  live?: LiveSchema;
  tableName?: (entity: string) => string;
}

/** What a frozen step does to the tables, and what nobody may decide for you. */
export class Migration {
  private static readonly INTEGER = /^(int|int4|integer)$/i;

  readonly changes: readonly StepChange[];

  /** What the DDL may not decide alone; empty means it can run whole. */
  readonly refusals: readonly Refusal[];

  /** Columns a step removed and another declaration of the table still holds, so nothing drops them. */
  readonly kept: readonly { table: string; column: string }[];

  constructor(step: SetDiff, private readonly tables: Tables, private readonly dialect: Dialect, { live, tableName = SqlName.table }: Planned = {}) {
    const changes: StepChange[] = [];
    const refusals: Refusal[] = [];
    const kept: { table: string; column: string }[] = [];

    for (const [entity, { changes: asked }] of Object.entries(step.entities)) {
      const name = tableName(entity);
      const table = tables.named(name);
      if (!table) {
        refusals.push({ entity, field: '*', reason: `no table '${name}' in this app — did the entity move?` });
        continue;
      }
      for (const decision of new EntityStep(entity, table, asked, dialect).decisions()) {
        if (!decision) continue;
        if ('refusal' in decision) refusals.push(decision.refusal);
        else if ('kept' in decision) kept.push({ table: name, column: decision.kept });
        else if (this.sqlOf(decision.change) !== undefined && !(live && this.isDone(decision.change, live))) changes.push(decision.change);
      }
    }

    this.changes = changes;
    this.refusals = refusals;
    this.kept = kept;
  }

  /** One statement per change, refused whole when one of them may not be decided here. */
  statements(): string[] {
    if (this.refusals.length > 0) {
      const named = this.refusals.map((one) => `  ${one.entity}.${one.field} — ${one.reason}`).join('\n');
      throw new Error(`This migration step cannot run as it is:\n${named}`);
    }

    return this.changes.map((change) => this.sqlOf(change)!);
  }

  /** `undefined` when this engine has nothing to run for it. */
  private sqlOf(change: StepChange): string | undefined {
    const { dialect } = this;
    switch (change.kind) {
      case 'renameColumn': return dialect.renameColumn(change.table, change.from, change.to);
      case 'dropColumn': return dialect.compiler.schema.alterTable(change.table).dropColumn(change.column).compile().sql;
      case 'widenColumn': return dialect.widenColumn(change.table, this.columnNamed(change));
    }
  }

  private columnNamed({ table, column }: { table: string; column: string }): Column {
    return this.tables.named(table)!.columns.find(({ name }) => name === column)!;
  }

  /** Whether the database is already past it; a table it lacks is created in its final shape. */
  private isDone(change: StepChange, live: LiveSchema): boolean {
    if (!live.has(change.table)) return true;
    if (change.kind === 'widenColumn') {
      const held = live.column(change.table, change.column) ?? live.column(change.table, change.before);

      return !Migration.INTEGER.test(held?.type ?? '');
    }

    return !live.column(change.table, change.kind === 'renameColumn' ? change.from : change.column);
  }
}
