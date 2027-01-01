import pc from 'picocolors';
import type { MigrationPlan } from '../../fronds/analysis/handlers/MigrateHandler.js';
import { ReportCommand } from '../../src/command/ReportCommand.js';

/** Prints the migration, and runs it with `--apply`. */
export default class MigrateCommand extends ReportCommand<MigrationPlan> {
  static override readonly example: string = 'fougere migrate --latest --apply';

  protected readonly address = 'migrate';

  protected override isRefusal({ refusals }: MigrationPlan): boolean {
    return refusals.length > 0;
  }

  protected show(plan: MigrationPlan): void {
    if (plan.refusals.length > 0) {
      const chain = plan.chain.length > 0 ? ` (${plan.chain.join(' → ')})` : '';
      const reasons = plan.refusals.map(
        ({ entity, field, reason }) => `${pc.bold(`${entity}.${field}`)} — ${reason}`,
      );
      throw new Error(
        [
          `This migration cannot run as it is${chain}:`,
          ...reasons,
          ...plan.warnings,
        ].join('\n'),
      );
    }

    const losses = plan.losses.filter(({ rows }) => rows > 0);
    const isLoss = (change: MigrationPlan['changes'][number]) =>
      change.kind === 'dropColumn' &&
      losses.some(
        ({ table, column }) => table === change.table && column === change.column,
      );
    for (const change of plan.changes.filter((one) => !isLoss(one)))
      this.ui.step(`${change.table}: ${this.describe(change)}`);
    for (const line of plan.added)
      this.ui.step(`create ${line.replace(/ — no (table|column)$/, '')}`);
    for (const { table, column, rows } of losses)
      this.ui.warn(
        `${table}: drop ${pc.bold(column)}, and what ${rows} row${rows === 1 ? '' : 's'} hold${rows === 1 ? 's' : ''} in it`,
      );
    for (const warning of plan.warnings) this.ui.warn(warning);

    const planned = plan.changes.length + plan.added.length;
    if (planned === 0 && plan.warnings.length > 0) {
      this.ui.info(
        'Nothing to add. What is warned above stays as it is: an existing column is never altered.',
      );

      return;
    }
    if (planned === 0 && plan.checked.length === 0) {
      this.ui.info('No SQL source in fougere.config.ts, nothing to migrate.');

      return;
    }
    if (planned === 0) {
      this.ui.success('Up to date');
      for (const { source, tables } of plan.checked)
        this.ui.step(`source ${pc.bold(source)}: ${tables.join(', ')}`);

      return;
    }
    if (plan.ran.length === 0) {
      const lost = losses.length === 0 ? '' : `, ${losses.length} of them losing data`;
      this.ui.info(
        `${planned} change${planned === 1 ? '' : 's'}${lost} — run again with ${pc.bold('--apply')} to make it so.`,
      );

      return;
    }
    this.ui.success(`${planned} change${planned === 1 ? '' : 's'} applied.`);
  }

  private describe(change: MigrationPlan['changes'][number]): string {
    if (change.kind === 'renameColumn')
      return `${pc.bold(change.from)} → ${pc.bold(change.to)}`;
    if (change.kind === 'widenColumn')
      return `${pc.bold(change.column)} takes any number`;

    return `drop ${pc.bold(change.column)}`;
  }
}
