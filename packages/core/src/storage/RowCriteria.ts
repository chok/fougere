import type { Fields } from '@fougere/schema';
import { Criterion, type ComparisonName } from './Criterion.js';
import { RowOrder } from './RowOrder.js';
import type { Values } from './Values.js';

/** What a caller asks of the rows of an entity, judged on one held in memory. */
export class RowCriteria {
  constructor(
    private readonly fields: Fields,
    private readonly criteria: Values,
  ) {}

  /** Two dates are the same when they name the same instant. */
  static isSame(value: unknown, expected: unknown): boolean {
    return (
      Object.is(value, expected) ||
      (value instanceof Date &&
        expected instanceof Date &&
        value.getTime() === expected.getTime())
    );
  }

  matches(row: Values): boolean {
    return Object.entries(this.criteria).every(([field, expected]) => {
      const criterion = Criterion.in(this.fields[field], expected);
      if (criterion)
        return criterion.entries.every(([name, bound]) =>
          this.holds(name, row[field] ?? null, bound),
        );

      const value = row[field] ?? null;

      return Array.isArray(expected)
        ? expected.some((one) => RowCriteria.isSame(value, one))
        : RowCriteria.isSame(value, expected);
    });
  }

  private holds(name: ComparisonName, value: unknown, expected: unknown): boolean {
    switch (name) {
      case 'gte':
        return this.isOrdered(value, expected, (one, other) => one >= other);
      case 'lte':
        return this.isOrdered(value, expected, (one, other) => one <= other);
      case 'gt':
        return this.isOrdered(value, expected, (one, other) => one > other);
      case 'lt':
        return this.isOrdered(value, expected, (one, other) => one < other);
      case 'ne':
        return !RowCriteria.isSame(value, expected);
      case 'contains':
        return value !== null && String(value).includes(String(expected));
      case 'notIn':
        return !(expected as readonly unknown[]).some((one) =>
          RowCriteria.isSame(value, one),
        );
      case 'isNull':
        return (value === null) === Boolean(expected);
      case 'between': {
        const [low, high] = expected as [unknown, unknown];

        return this.holds('gte', value, low) && this.holds('lte', value, high);
      }
    }
  }

  /** Nothing is before or after a value that is not there. */
  private isOrdered(
    value: unknown,
    expected: unknown,
    holds: (one: number, other: number) => boolean,
  ): boolean {
    return value !== null && holds(RowOrder.valueOf(value), RowOrder.valueOf(expected));
  }
}
