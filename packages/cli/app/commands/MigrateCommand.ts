import type { App } from '@fougere/core';
import type { ui as createUi } from '../../src/ui.js';
import { ask } from '../../src/ask.js';
import type { MigrationPlan } from '../../fronds/analysis/handlers/MigrateHandler.js';
import pc from 'picocolors';
import { machineWanted, printMachine } from '../../src/machine.js';

type Ui = ReturnType<typeof createUi>;

/** Prints the migration, and runs it with `--apply`. */
export default class MigrateCommand {
  constructor(private app: App, private ui: Ui) {}

  private static said(change: MigrationPlan['changes'][number]): string {
    if (change.kind === 'renameColumn') return `${pc.bold(change.from)} → ${pc.bold(change.to)}`;
    if (change.kind === 'widenColumn') return `${pc.bold(change.column)} takes any number`;

    return `drop ${pc.bold(change.column)}`;
  }

  async run(raw: Record<string, unknown>) {
    const result = await ask<MigrationPlan>(this.app, 'migrate', raw);

    if (result.refusals.length > 0) process.exitCode = 1;
    if (machineWanted(raw)) return printMachine(result);

    if (result.refusals.length > 0) {
      const chain = result.chain.length > 0 ? ` (${result.chain.join(' → ')})` : '';
      this.ui.error(`This migration cannot run as it is${chain}:`);
      for (const one of result.refusals) this.ui.step(`${pc.bold(`${one.entity}.${one.field}`)} — ${one.reason}`);

      return;
    }

    for (const change of result.changes) this.ui.step(`${change.table}: ${MigrateCommand.said(change)}`);
    for (const line of result.added) this.ui.step(`create ${line.replace(/ — no (table|column)$/, '')}`);
    for (const warning of result.warnings) this.ui.warn(warning);

    const planned = result.changes.length + result.added.length;
    if (planned === 0 && result.warnings.length > 0) {
      this.ui.info('Nothing to add. What is warned above stays as it is: an existing column is never altered.');

      return;
    }
    if (planned === 0 && result.checked.length === 0) {
      this.ui.info('No SQL source in fougere.config.ts, nothing to migrate.');

      return;
    }
    if (planned === 0) {
      this.ui.success('Up to date');
      for (const { source, tables } of result.checked) this.ui.step(`source ${pc.bold(source)}: ${tables.join(', ')}`);

      return;
    }
    if (result.ran.length === 0) {
      this.ui.info(`${planned} change(s) — run again with ${pc.bold('--apply')} to make it so.`);

      return;
    }
    this.ui.success(`${planned} change(s) applied.`);
  }
}
