import type { Plugged } from '@fougere/core';
import pc from 'picocolors';
import type { Typed } from '../../src/command/Command.js';
import { ReportCommand } from '../../src/command/ReportCommand.js';

/** What answers each port, frond by frond, then what the app is made of; every registry with `--all`. */
export default class PortsCommand extends ReportCommand<Plugged[]> {
  static override readonly example: string = 'fougere ports';

  private static readonly SHOWN = 8;

  /** The registries an app chooses among; the others are Fougere's own. */
  private static readonly CHOSEN: ReadonlySet<string> = new Set([
    'source type',
    'protocol',
    'transport',
    'state',
    'extension',
  ]);

  protected readonly address = 'ports';

  protected show(ports: Plugged[], typed: Typed): void {
    const byFrond = Map.groupBy(
      ports.filter(({ frond }) => frond),
      ({ frond }) => frond!,
    );
    for (const [frond, own] of byFrond)
      this.list(
        own.toSorted((one, other) => this.rankOf(one) - this.rankOf(other)),
        `Frond ${frond}`,
      );

    const registries = ports.filter(({ by, frond }) => by === 'name' && !frond);
    this.list(
      registries.filter(
        ({ point }) => typed.all === true || PortsCommand.CHOSEN.has(point),
      ),
      'By name',
    );
    if (typed.all !== true) this.ui.aside('\nEvery registry: fougere ports --all');
  }

  private list(ports: readonly Plugged[], title: string): void {
    this.ui.section(
      ports
        .map(
          (port) =>
            `  ${port.point}${port.subject ? ` ${pc.dim(port.subject)}` : ''}  ${pc.dim('·')}  ${this.answersOf(port)}`,
        )
        .join('\n'),
      title,
    );
  }

  private answersOf({ answers, by, point }: Plugged): string {
    if (answers.length === 0) return pc.dim('nothing');
    const isOrdered = by === 'type' || point === 'extension';
    const shown = answers
      .slice(0, PortsCommand.SHOWN)
      .join(isOrdered ? pc.dim(' → ') : ', ');

    return answers.length > PortsCommand.SHOWN
      ? `${shown} ${pc.dim(`… ${answers.length} in all`)}`
      : shown;
  }

  /** Where a frond answers, then the ports of its own, then those Fougere gives every frond. */
  private rankOf({ point }: Plugged): number {
    if (point === 'served at') return 0;

    return point.includes('<') ? 2 : 1;
  }
}
