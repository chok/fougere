/** How many measures fell under each bound, in seconds. */
export class Histogram {
  count = 0;

  sum = 0;

  /** One more than the bounds: the last holds everything above the highest. */
  readonly buckets: number[];

  constructor(readonly bounds: readonly number[]) {
    this.buckets = bounds.concat(Infinity).map(() => 0);
  }

  observe(ms: number): void {
    const seconds = ms / 1000;
    const under = this.bounds.findIndex((bound) => seconds <= bound);
    this.count += 1;
    this.sum += seconds;
    this.buckets[under === -1 ? this.bounds.length : under]! += 1;
  }
}
