import type { App } from '@fougere/core';
import type SyncHandler from '../../fronds/scaffold/handlers/SyncHandler.js';
import { ask } from '../../src/ask.js';
import type { ui as createUi } from '../../src/ui.js';

type Ui = ReturnType<typeof createUi>;

/** `fougere sync`, saying what it wrote and what the host no longer serves. */
export default class SyncCommand {
  constructor(private app: App, private ui: Ui) {}

  async run(raw: Record<string, unknown>) {
    if (!raw.frond || !raw.from) throw new Error('Usage: fougere sync <frond> --from <url>');

    const { path, entities, removed } = await ask<Awaited<ReturnType<SyncHandler['execute']>>>(this.app, 'sync', raw);
    this.ui.success(`${raw.frond} written from ${raw.from}: ${entities.join(', ')}`);
    if (removed.length > 0) this.ui.warn(`gone from the host: ${removed.join(', ')}`);
    this.ui.info(`${path} — commit it, and import from @fronds/${raw.frond}.`);
  }
}
