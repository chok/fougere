import type { App } from '@fougere/core';
import type BuildFrondHandler from '../../fronds/scaffold/handlers/BuildFrondHandler.js';
import { ask } from '../../src/ask.js';
import type { ui as createUi } from '../../src/ui.js';

type Ui = ReturnType<typeof createUi>;

/** `fougere build-frond`, saying what the package holds. */
export default class BuildFrondCommand {
  constructor(private app: App, private ui: Ui) {}

  async run(raw: Record<string, unknown>) {
    if (!raw.frond) throw new Error('Usage: fougere build-frond <frond>');

    const { path, entities } = await ask<Awaited<ReturnType<BuildFrondHandler['execute']>>>(this.app, 'buildFrond', raw);
    this.ui.success(`${raw.frond} compiled: ${entities.join(', ')}`);
    this.ui.info(`${path} — publish the directory above it.`);
  }
}
