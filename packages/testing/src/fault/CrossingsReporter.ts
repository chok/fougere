import { Crossings } from './Crossings.js';

/** The Vitest reporter naming, once every project ran, the calls to another process no test broke. */
export class CrossingsReporter {
  private readonly crossings: Crossings;

  constructor(root: string) {
    this.crossings = new Crossings(root);
  }

  onTestRunStart(): void {
    this.crossings.clear();
  }

  onTestRunEnd(): void {
    const neverBroken = this.crossings.neverBroken();
    if (neverBroken.length === 0) return;
    console.log(
      `\nCalls to another process no test broke (give one a fault: faults: { '${neverBroken[0]}': down() }):`,
    );
    for (const operation of neverBroken) console.log(`  ${operation}`);
  }
}
