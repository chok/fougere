import type { Fields } from '@fougere/schema';
import { comparisonOf, comparisonsIn, type Comparison, type ComparisonName } from './Comparison.js';
import { RowOrder } from './RowOrder.js';
import type { Values } from './Values.js';

/** What a caller asks of the rows of an entity, judged on one held in memory. */
export class RowCriteria {
  constructor(private readonly fields: Fields, private readonly criteria: Values) {}

  /** Two dates are the same when they name the same instant. */
  static isSame(held: unknown, written: unknown): boolean {
    return Object.is(held, written) || (held instanceof Date && written instanceof Date && held.getTime() === written.getTime());
  }

  matches(row: Values): boolean {
    return Object.entries(this.criteria).every(([field, asked]) => {
      const comparison = comparisonOf(this.fields[field], asked);
      if (comparison) return this.compares(row[field], comparison);

      const held = row[field] ?? null;

      return Array.isArray(asked) ? asked.some((one) => RowCriteria.isSame(held, one)) : RowCriteria.isSame(held, asked);
    });
  }

  private compares(held: unknown, comparison: Comparison): boolean {
    return comparisonsIn(comparison).every(([name, asked]) => this.holds(name, held ?? null, asked));
  }

  private holds(name: ComparisonName, held: unknown, asked: unknown): boolean {
    switch (name) {
      case 'gte': return this.isOrdered(held, asked, (one, other) => one >= other);
      case 'lte': return this.isOrdered(held, asked, (one, other) => one <= other);
      case 'gt': return this.isOrdered(held, asked, (one, other) => one > other);
      case 'lt': return this.isOrdered(held, asked, (one, other) => one < other);
      case 'ne': return !RowCriteria.isSame(held, asked);
      case 'contains': return held !== null && String(held).includes(String(asked));
      case 'notIn': return !(asked as readonly unknown[]).some((one) => RowCriteria.isSame(held, one));
      case 'isNull': return (held === null) === Boolean(asked);
      case 'between': {
        const [low, high] = asked as [unknown, unknown];

        return this.holds('gte', held, low) && this.holds('lte', held, high);
      }
    }
  }

  /** Nothing is before or after a value that is not there. */
  private isOrdered(held: unknown, asked: unknown, holds: (one: number, other: number) => boolean): boolean {
    return held !== null && holds(RowOrder.valueOf(held), RowOrder.valueOf(asked));
  }
}
