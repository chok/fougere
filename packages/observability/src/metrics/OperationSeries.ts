import type { FinishedSpan } from '../trace/FinishedSpan.js';
import { Histogram } from './Histogram.js';

/** What tells one series from another, all of it written in the code but the error. */
export type Dimensions = Pick<
  FinishedSpan,
  'frond' | 'address' | 'operation' | 'crossing' | 'outcome' | 'error'
>;

/** What the calls of one operation measured, those that ended the same way and at the same end of a hop. */
export class OperationSeries {
  readonly duration: Histogram;

  /** What each did itself, with what it waited for taken out. */
  readonly self: Histogram;

  /** Every statement these calls ran. Against their count, it is statements per call. */
  statements = 0;

  /** `crossing` is `sent` where another process answered, which counts the call too: a total over processes leaves one end out. */
  constructor(
    readonly dimensions: Dimensions,
    bounds: readonly number[],
  ) {
    this.duration = new Histogram(bounds);
    this.self = new Histogram(bounds);
  }

  static dimensionsOf({
    frond,
    address,
    operation,
    crossing,
    outcome,
    error,
  }: Dimensions): Dimensions {
    return { frond, address, operation, crossing, outcome, error };
  }

  static keyOf({ address, operation, crossing, outcome, error }: Dimensions): string {
    return JSON.stringify([address, operation, crossing, outcome, error]);
  }

  observe({ ms, selfMs, statements }: FinishedSpan): void {
    this.duration.observe(ms);
    this.self.observe(selfMs);
    this.statements += statements;
  }
}
