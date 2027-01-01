import type SyncHandler from '../../fronds/scaffold/handlers/SyncHandler.js';
import { Command, type Typed } from '../../src/command/Command.js';

/** `fougere sync`, saying what it wrote and what the host no longer serves. */
export default class SyncCommand extends Command {
  static override readonly example: string =
    'fougere sync blog --from https://blog.example.com';

  async run(typed: Typed): Promise<void> {
    const { path, entities, removed } = await this.ask<
      Awaited<ReturnType<SyncHandler['execute']>>
    >('sync', typed);
    this.ui.success(`${typed.frond} written from ${typed.from}: ${entities.join(', ')}`);
    if (removed.length > 0) this.ui.warn(`gone from the host: ${removed.join(', ')}`);
    this.ui.info(`${path} — commit it, and import from @fronds/${typed.frond}.`);
  }
}
