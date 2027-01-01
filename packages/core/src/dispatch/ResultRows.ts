import type { Cardinality } from '../wire/Cardinality.js';

/** The rows of an answer, whatever holds them: one row, a list and what it says of the rest, or a page. */
export class ResultRows {
  private constructor(
    readonly rows: readonly unknown[],
    private readonly refill: (rows: unknown[]) => unknown,
    readonly isAlone: boolean,
  ) {}

  /** An array of `items` belongs to a page when declared as such or when the row has no `items` field. */
  static fromAnswer(
    answer: unknown,
    fields: Record<string, unknown>,
    cardinality?: Cardinality,
  ): ResultRows {
    if (Array.isArray(answer))
      return new ResultRows(
        answer,
        (rows) => Object.assign(rows, ResultRows.saidBeside(answer)),
        false,
      );

    const { items } = (answer ?? {}) as { items?: unknown };
    const isPage =
      typeof answer === 'object' &&
      Array.isArray(items) &&
      (cardinality === 'page' || !('items' in fields));
    if (isPage)
      return new ResultRows(items, (rows) => ({ ...answer, items: rows }), false);

    return new ResultRows([answer], ([row]) => row, true);
  }

  with(rows: unknown[]): unknown {
    return this.refill(rows);
  }

  /** What a list a storage answered carries beside its rows: `total`, `hasMore`. */
  private static saidBeside(list: unknown[]): Record<string, unknown> {
    return Object.fromEntries(Object.entries(list).filter(([key]) => !/^\d+$/.test(key)));
  }
}
