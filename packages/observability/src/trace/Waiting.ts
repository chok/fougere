/** The time a step spent waiting for others: two that ran together are waited for once. */
export class Waiting {
  /** Apart from one another, in order: they come as they end. */
  private readonly periods: { start: number; end: number }[] = [];

  add(start: number, end: number): void {
    let first = start;
    while (this.periods.length > 0 && this.periods.at(-1)!.end >= first)
      first = Math.min(first, this.periods.pop()!.start);
    this.periods.push({ start: first, end });
  }

  get ms(): number {
    return this.periods.reduce((sum, { start, end }) => sum + end - start, 0);
  }
}
