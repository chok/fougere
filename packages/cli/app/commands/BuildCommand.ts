import type { BuildReport } from '../../fronds/analysis/handlers/BuildHandler.js';
import { ReportCommand } from '../../src/command/ReportCommand.js';

/** `fougere build`, reporting what it wrote. */
export default class BuildCommand extends ReportCommand<BuildReport> {
  static override readonly example: string = 'fougere build';

  protected readonly address = 'build';

  protected show({
    fronds,
    entities,
    handlers,
    built,
    files,
    diagnostics,
  }: BuildReport): void {
    if (fronds.length === 0)
      return this.ui.warn('No fronds found. Run this from a Fougere project.');

    this.ui.success(
      `${fronds.length} frond(s), ${entities} entities, ${handlers} handlers: ${fronds.join(', ')}`,
    );
    for (const diagnostic of diagnostics) this.ui.warn(diagnostic);
    this.ui.info(`${built}/ holds ${files} JavaScript file(s). Next: fougere serve`);
  }
}
