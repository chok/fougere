import type PackHandler from '../../fronds/scaffold/handlers/PackHandler.js';
import { Command, type Typed } from '../../src/command/Command.js';

/** `fougere pack`, saying what the package holds. */
export default class PackCommand extends Command {
  static override readonly example: string = 'cd fronds/blog && fougere pack';

  async run(typed: Typed): Promise<void> {
    const { path, entities } = await this.ask<
      Awaited<ReturnType<PackHandler['execute']>>
    >('pack', typed);
    this.ui.success(`${typed.frond} compiled: ${entities.join(', ')}`);
    this.ui.info(`${path} — publish the directory above it.`);
  }
}
