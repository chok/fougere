import type BuildFrondHandler from '../../fronds/scaffold/handlers/BuildFrondHandler.js';
import { Command, type Typed } from '../../src/command/Command.js';

/** `fougere build-frond`, saying what the package holds. */
export default class BuildFrondCommand extends Command {
  async run(typed: Typed): Promise<void> {
    const { path, entities } = await this.ask<Awaited<ReturnType<BuildFrondHandler['execute']>>>('buildFrond', typed);
    this.ui.success(`${typed.frond} compiled: ${entities.join(', ')}`);
    this.ui.info(`${path} — publish the directory above it.`);
  }
}
