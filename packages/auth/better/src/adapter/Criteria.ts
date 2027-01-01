import type { CleanedWhere } from 'better-auth/adapters';
import { FougereError } from '@fougere/core';

type Criterion = Record<string, unknown>;

/** What better-auth asks of rows, as a storage reads it. */
export class Criteria {
  /** How a storage names each comparison better-auth makes; a comparison absent from here is refused. */
  private static readonly COMPARISONS: Readonly<Record<string, string>> = {
    ne: 'ne',
    lt: 'lt',
    lte: 'lte',
    gt: 'gt',
    gte: 'gte',
    not_in: 'notIn',
    contains: 'contains',
  };

  constructor(private readonly where: readonly CleanedWhere[] = []) {}

  /** Every clause at once: a field asked twice keeps both of its comparisons. */
  get fields(): Criterion {
    const fields: Criterion = {};
    for (const clause of this.where) {
      const asked = this.criterionOf(clause);
      const before = fields[clause.field];
      fields[clause.field] =
        this.isComparison(before) && this.isComparison(asked)
          ? { ...before, ...asked }
          : asked;
    }

    return fields;
  }

  private criterionOf({
    field,
    operator,
    value,
    connector,
    mode,
  }: CleanedWhere): unknown {
    if (connector === 'OR' && this.where.length > 1)
      return this.refuse(field, 'one clause or another');
    if (mode === 'insensitive' && typeof value === 'string')
      return this.refuse(field, 'a text whatever its case');
    if (operator === 'eq' || operator === 'in') return value;

    const comparison = Criteria.COMPARISONS[operator];

    return comparison === undefined
      ? this.refuse(field, `the operator '${operator}'`)
      : { [comparison]: value };
  }

  private isComparison(value: unknown): value is Criterion {
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      !(value instanceof Date)
    );
  }

  private refuse(field: string, asked: string): never {
    throw new FougereError(
      `better-auth asks for ${asked} on '${field}', which a storage has no way to say.`,
    );
  }
}
