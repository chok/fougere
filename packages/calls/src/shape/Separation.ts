import { TopologyDeclaration, Splittability, type App } from '@fougere/core';
import type { FrondCrossings } from './FrondCrossings.js';

/** What changes when a frond moves to a process of its own, or comes back into this one. */
export interface SeparationReport {
  /** The calls each operation would send over the network, or sends today; those that send none are left out. */
  costs: { operation: string; runs: number; perRun: number }[];
  /** How many operations were asked and would send none. */
  free: number;
  /** What would break. */
  obstacles: string[];
  /** The lines of `fougere.config.ts` that move it. */
  config: string;
  /** What starts it once moved. */
  command: string;
}

/** One frond, and what running it elsewhere costs: the calls counted at its border, what its code reaches, the line that moves it. */
export class Separation {
  /** The app itself listens on 4100 when nothing says otherwise. */
  private static readonly FIRST_PORT = 4101;

  constructor(
    private readonly app: App,
    private readonly crossings: FrondCrossings,
    private readonly frond: string,
  ) {}

  report(): SeparationReport {
    const operations = this.crossings
      .operations()
      .filter(({ runs }) => runs > 0)
      .map(({ operation, runs, crossings }) => ({
        operation,
        runs,
        calls: crossings
          .filter((one) => this.isAtBorder(one))
          .reduce((sum, { calls }) => sum + calls, 0),
      }));
    const costly = operations.filter(({ calls }) => calls > 0);

    return {
      costs: costly
        .map(({ operation, runs, calls }) => ({
          operation,
          runs,
          perRun: Math.round((calls / runs) * 10) / 10,
        }))
        .sort((one, other) => other.perRun - one.perRun),
      free: operations.length - costly.length,
      obstacles: this.isElsewhere(this.frond)
        ? []
        : [...this.outOfReach(), ...this.unheardEvents()],
      config: this.config(),
      command: this.isElsewhere(this.frond) ? 'fougere dev' : `fougere dev ${this.frond}`,
    };
  }

  /** The two sides run in this process today, or one of them is the frond that would come back. */
  private isAtBorder({ from, to }: { from: string; to: string }): boolean {
    const other = from === this.frond ? to : from;

    return (from === this.frond || to === this.frond) && !this.isElsewhere(other);
  }

  private isElsewhere(frond: string): boolean {
    return this.app.remotes[frond] !== undefined;
  }

  /** What one side asks for that only the other holds, which no process hands to another. */
  private outOfReach(): string[] {
    return Splittability.fromApp(this.app)
      .violations()
      .filter(
        ({ frond, dependsOn }) =>
          (frond === this.frond) !== (dependsOn.frond === this.frond),
      )
      .map(({ message }) => message);
  }

  /** An event goes from a process to an address, and an app has none. */
  private unheardEvents(): string[] {
    return TopologyDeclaration.read(this.app)
      .edges.filter(
        ({ from, to, events }) => from === this.frond && events && !this.isElsewhere(to),
      )
      .map(
        ({ to, events }) =>
          `'${to}' listens to ${events!.join(', ')}, and a process that has no url cannot be reached: '${to}' would hear nothing. Give it a process too.`,
      );
  }

  private config(): string {
    if (this.isElsewhere(this.frond)) return `// take '${this.frond}' out of processes:`;

    const taken = Object.values(this.app.remotes);
    let port = Separation.FIRST_PORT;
    while (taken.some((url) => url.includes(`:${port}`))) port++;

    return `processes: {\n  ${this.frond}: {\n    url: 'http://127.0.0.1:${port}',\n    fronds: ['${this.frond}'],\n  },\n},`;
  }
}
