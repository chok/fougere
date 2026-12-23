import type { Change } from '@fougere/schema';
import type { App } from '@fougere/core';
import type { ui as createUi } from '../../src/ui.js';
import { ask } from '../../src/ask.js';
import type { FreezeInspection } from '../../fronds/analysis/handlers/FreezeHandler.js';
import pc from 'picocolors';
import { machineWanted, printMachine } from '../../src/machine.js';

type Ui = ReturnType<typeof createUi>;

/** Cuts a version: inspects, asks what only a human knows, then records. */
export default class FreezeCommand {
  constructor(private app: App, private ui: Ui) {}

  async run(raw: Record<string, unknown>) {
    if (!raw.version) throw new Error('Usage: fougere freeze <version>');

    const freeze = (input: Record<string, unknown>) =>
      ask<FreezeInspection>(this.app, 'freeze', input);

    const seen = await freeze(raw);

    if (!seen.written && seen.entities.length > 0 && (machineWanted(raw) || !process.stdin.isTTY)) process.exitCode = 1;
    if (machineWanted(raw)) return printMachine(seen);

    if (seen.entities.length === 0) {
      this.ui.warn('No entities found. Run this from a Fougere project root.');

      return;
    }

    if (seen.written) {
      this.report(seen);

      return;
    }

    if (!process.stdin.isTTY) throw new Error(this.undecided(seen));

    const { renamed, dropped } = await this.settle(seen);
    this.report(await freeze({ ...raw, renamed, dropped: [raw.dropped, ...dropped].filter(Boolean).join(',') || undefined }));
  }

  /** What to write when nobody is there to answer. */
  private undecided({ ambiguous }: FreezeInspection): string {
    const lines = Object.entries(ambiguous).flatMap(([entity, pairs]) => pairs.map(({ removed, added }) =>
      `  ${entity}.${removed} — renamed: previous: { ${added}: '${removed}' } on the entity; gone: --dropped ${entity}.${removed}`));

    return ['Nothing was recorded: a field left and a field of the same shape appeared.', ...lines].join('\n');
  }

  private async settle(seen: FreezeInspection): Promise<{ renamed: Record<string, Record<string, string>>; dropped: string[] }> {
    const renamed: Record<string, Record<string, string>> = {};
    const dropped: string[] = [];
    const pending = Object.entries(seen.ambiguous);

    this.ui.warn('A field left and a field of the same shape appeared. Only you know which.');

    for (const [entity, pairs] of pending) {
      const byRemoved = new Map<string, string[]>();
      for (const { removed, added } of pairs) byRemoved.set(removed, [...(byRemoved.get(removed) ?? []), added]);

      for (const [removed, pairedWith] of byRemoved) {
        const candidates = pairedWith.filter((added) => !Object.values(renamed[entity] ?? {}).includes(added));
        if (candidates.length === 0) continue;

        const answer = await this.ui.select({
          message: `${entity}.${pc.bold(removed)} — what happened to it?`,
          options: [
            ...candidates.map((added) => ({ value: added, label: `renamed to ${added}`, hint: 'the data moves with it' })),
            { value: '', label: 'dropped', hint: 'the column goes, and what it held goes with it' },
          ],
        });
        if (answer) renamed[entity] = { ...renamed[entity], [removed]: answer };
        else dropped.push(`${entity}.${removed}`);
      }
    }

    return { renamed, dropped };
  }

  private report(written: FreezeInspection) {
    const { step } = written;
    if (!step) {
      this.ui.success(`${written.version} recorded — ${written.entities.length} entities, and nothing before it`);

      return;
    }

    const moved = Object.entries(step.entities);
    const count = moved.reduce((total, [, answer]) => total + answer.changes.length, 0);

    this.ui.success(`${written.version} recorded — ${count} change(s) since ${written.previous}`);
    for (const [entity, answer] of moved) {
      this.ui.step(`${pc.bold(entity)} — ${answer.changes.map(describeChange).join(', ')}`);
    }
    for (const [entity, answer] of moved) {
      for (const change of answer.changes) {
        if (change.kind === 'removed') {
          this.ui.warn(
            `${entity}.${change.field} and its data are deleted at the next migrate. If it was renamed, say so on the field with previous:. `
            + `To keep the column, write kept: { ${entity}: ['${change.field}'] } in the from.json of ${written.version}.`,
          );
        }
      }
    }
    if (step.entitiesAdded.length > 0) this.ui.step(`new: ${step.entitiesAdded.join(', ')}`);
    if (step.entitiesRemoved.length > 0) this.ui.step(`gone: ${step.entitiesRemoved.join(', ')}`);
  }
}

function describeChange(change: Change): string {
  if (change.kind === 'renamed') return `${change.from} → ${change.to}`;
  if (change.kind === 'restated') return `${change.field}: ${change.axis} moved`;

  return `${change.kind} ${change.field}`;
}
