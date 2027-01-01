import { type Field, Shapes } from '@fougere/schema';

/** The comparisons a criterion may name, besides equality and membership. */
export interface Comparison {
  gte?: unknown;
  lte?: unknown;
  gt?: unknown;
  lt?: unknown;
  ne?: unknown;
  /** Both bounds, inclusive — `between: [1500, 4000]`. */
  between?: [unknown, unknown];
  contains?: string;
  notIn?: readonly unknown[];
  isNull?: boolean;
}

export type ComparisonName = keyof Comparison;

/**
 * What a caller asks of one field, when it is a comparison rather than a value.
 * Ex: `{ gte: 1500 }` on a number.
 */
export class Criterion {
  static readonly COMPARISONS = Object.keys({
    gte: true,
    lte: true,
    gt: true,
    lt: true,
    ne: true,
    between: true,
    contains: true,
    notIn: true,
    isNull: true,
  } satisfies Record<ComparisonName, true>);

  private constructor(readonly comparison: Comparison) {}

  /** Nothing for a value or a list of values; an object is a value too, on a field that holds one. */
  static in(field: Field | undefined, criterion: unknown): Criterion | undefined {
    if (
      criterion === null ||
      typeof criterion !== 'object' ||
      Array.isArray(criterion) ||
      criterion instanceof Date
    )
      return undefined;
    if (!field || Shapes.typeOf(field.shape) === 'object') return undefined;

    return new Criterion(criterion);
  }

  /** In the order the caller wrote them. */
  get entries(): [ComparisonName, unknown][] {
    return Object.entries(this.comparison).filter(
      (entry): entry is [ComparisonName, unknown] =>
        Criterion.COMPARISONS.includes(entry[0]),
    );
  }

  /** The names that are no comparison, a typo most of the time. */
  get unknownNames(): string[] {
    return Object.keys(this.comparison).filter(
      (name) => !Criterion.COMPARISONS.includes(name),
    );
  }
}
