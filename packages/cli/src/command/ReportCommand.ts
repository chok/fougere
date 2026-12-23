import { Command, type Typed } from './Command.js';

/** A command that prints what its operation answers: for a reader, or whole with `--json`. */
export abstract class ReportCommand<Report> extends Command {
  /** The operation it asks. */
  protected abstract readonly address: string;

  async run(typed: Typed): Promise<void> {
    const report = await this.ask<Report>(this.address, typed);
    if (this.isRefusal(report)) process.exitCode = 1;
    if (typed.json === true) return this.ui.json(report);

    await this.show(report, typed);
  }

  /** Whether the command exits 1 once the report is printed. */
  protected isRefusal(_report: Report): boolean {
    return false;
  }

  protected abstract show(report: Report, typed: Typed): Promise<void> | void;
}
