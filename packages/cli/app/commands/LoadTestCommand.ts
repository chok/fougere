import type { LoadScenario } from '../../fronds/analysis/handlers/LoadTestHandler.js';
import { ReportCommand } from '../../src/command/ReportCommand.js';

/** Writes the load scenario the project describes; the weights, stages and thresholds are yours. */
export default class LoadTestCommand extends ReportCommand<LoadScenario> {
  static override readonly example: string = 'fougere load-test --out load.js';

  protected readonly address = 'loadTest';

  protected show({ operations, file, script, facade }: LoadScenario): void {
    if (operations.length === 0) return this.ui.warn('No operation to put under load.');
    if (!file) return this.ui.line(script.trimEnd());

    this.ui.success(
      `${operations.length} operation(s) against ${facade}: ${operations.join(', ')}`,
    );
    this.ui.info(
      `${file} — edit its weights, stages and thresholds, then: k6 run ${file}`,
    );
  }
}
