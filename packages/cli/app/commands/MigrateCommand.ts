import pc from 'picocolors';
import type { MigrationPlan } from '../../fronds/analysis/handlers/MigrateHandler.js';
import { ReportCommand } from '../../src/command/ReportCommand.js';

/** Prints the migration, and runs it with `--apply`. */
export default class MigrateCommand extends ReportCommand<MigrationPlan> {
  protected readonly address = 'migrate';

  protected override isRefusal({ refusals }: MigrationPlan): boolean {
    return refusals.length > 0;
  }

  protected show(plan: MigrationPlan): void {
    if (plan.refusals.length > 0) {
      const chain = plan.chain.length > 0 ? ` (${plan.chain.join(' → ')})` : '';
      const reasons = plan.refusals.map(({ entity, field, reason }) => `${pc.bold(`${entity}.${field}`)} — ${reason}`);
      throw new Error([`This migration cannot run as it is${chain}:`, ...reasons, ...plan.warnings].join('\n'));
    }

    for (const change of plan.changes) this.ui.step(`${change.table}: ${this.describe(change)}`);
    for (const line of plan.added) this.ui.step(`create ${line.replace(/ — no (table|column)$/, '')}`);
    for (const warning of plan.warnings) this.ui.warn(warning);

    const planned = plan.changes.length + plan.added.length;
    if (planned === 0 && plan.warnings.length > 0) {
      this.ui.info('Nothing to add. What is warned above stays as it is: an existing column is never altered.');

      return;
    }
    if (planned === 0 && plan.checked.length === 0) {
      this.ui.info('No SQL source in fougere.config.ts, nothing to migrate.');

      return;
    }
    if (planned === 0) {
      this.ui.success('Up to date');
      for (const { source, tables } of plan.checked) this.ui.step(`source ${pc.bold(source)}: ${tables.join(', ')}`);

      return;
    }
    if (plan.ran.length === 0) {
      this.ui.info(`${planned} change(s) — run again with ${pc.bold('--apply')} to make it so.`);

      return;
    }
    this.ui.success(`${planned} change(s) applied.`);
  }

  private describe(change: MigrationPlan['changes'][number]): string {
    if (change.kind === 'renameColumn') return `${pc.bold(change.from)} → ${pc.bold(change.to)}`;
    if (change.kind === 'widenColumn') return `${pc.bold(change.column)} takes any number`;

    return `drop ${pc.bold(change.column)}`;
  }
}
