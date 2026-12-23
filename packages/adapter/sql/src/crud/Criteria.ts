import { comparisonOf, comparisonsIn, type Comparison } from '@fougere/core/contract';
import { sql, type RawBuilder } from 'kysely';
import { Slices } from './Slices.js';
import type { RowMapping } from './RowMapping.js';

/** A Kysely query taking a `where`, whatever it reads or writes. */
export interface Filtered<Query> {
  where(column: string, operator: string, value: unknown): Query;
  where(expression: RawBuilder<unknown> | ((builder: any) => unknown)): Query;
}

/** What `findBy({ email })` and `list({ where })` ask of the rows. */
export class Criteria {
  private static readonly OPERATORS = { gte: '>=', lte: '<=', gt: '>', lt: '<' } as const;

  constructor(
    private readonly rows: RowMapping,
    private readonly asked: Record<string, unknown>,
    /** How many values one statement may bind. */
    private readonly maxBindings: number,
  ) {}

  apply<Query extends Filtered<Query>>(query: Query): Query {
    return Object.entries(this.asked).reduce((narrowed, [field, value]) => {
      const comparison = comparisonOf(this.rows.fields[field], value);
      if (comparison) return this.compared(narrowed, field, comparison);

      return this.among(narrowed, field, Array.isArray(value) ? value : [value]);
    }, query);
  }

  /** The same criteria as several, when one lists more values than a statement binds. */
  parts(): Criteria[] {
    const [oversized, ...others] = this.oversized();
    if (!oversized) return [this];
    if (others.length > 0) {
      throw new Error(
        `${this.rows.table.name}: ${[oversized, ...others].map(([field]) => `\`${field}\``).join(' and ')} each have more than `
        + `${this.maxBindings} values. Split one of them yourself before the call.`,
      );
    }
    const [field, values] = oversized;

    return Slices.of([...values], this.maxBindings).map((slice) => new Criteria(this.rows, { ...this.asked, [field]: slice }, this.maxBindings));
  }

  /** Refuses a list of values one page cannot be asked with. */
  refuseOversized(gesture: string): void {
    for (const [field, values] of this.oversized()) {
      throw new Error(
        `${this.rows.table.name}.${gesture}(): \`${field}\` has ${values.size} values, more than the ${this.maxBindings} `
        + `this database accepts in one query. Use \`findAllByKeys('${field}', keys)\`, which splits them.`,
      );
    }
  }

  private oversized(): [string, Set<unknown>][] {
    return Object.entries(this.asked)
      .flatMap(([field, value]) => (Array.isArray(value) ? [[field, new Set(value)] as [string, Set<unknown>]] : []))
      .filter(([, values]) => values.size > this.maxBindings);
  }

  private compared<Query extends Filtered<Query>>(query: Query, field: string, comparison: Comparison): Query {
    const column = this.rows.column(field);
    const bound = (value: unknown) => this.rows.sought(field, value);

    return comparisonsIn(comparison).reduce((narrowed, [name, value]) => {
      switch (name) {
        case 'gte':
        case 'lte':
        case 'gt':
        case 'lt': return narrowed.where(column, Criteria.OPERATORS[name], bound(value));
        case 'ne': return this.notAmong(narrowed, field, [value]);
        case 'notIn': return this.notAmong(narrowed, field, value as readonly unknown[]);
        case 'contains': return narrowed.where(sql`${sql.ref(column)} like ${`%${String(value).replace(/[!%_]/g, '!$&')}%`} escape '!'`);
        case 'isNull': return narrowed.where(column, value ? 'is' : 'is not', null);
        case 'between': {
          const [low, high] = value as [unknown, unknown];

          return narrowed.where(column, '>=', bound(low)).where(column, '<=', bound(high));
        }
      }
    }, query);
  }

  /** The rows holding one of these values, `null` read as a value as JavaScript does. */
  private among<Query extends Filtered<Query>>(query: Query, field: string, values: readonly unknown[]): Query {
    const column = this.rows.column(field);
    const { held, takesNull } = this.told(field, values);

    return query.where((is) => is.or([
      ...(held.length > 0 ? [is(column, 'in', held)] : []),
      ...(takesNull ? [is(column, 'is', null)] : []),
    ]));
  }

  private notAmong<Query extends Filtered<Query>>(query: Query, field: string, values: readonly unknown[]): Query {
    if (values.length === 0) return query;
    const column = this.rows.column(field);
    const { held, takesNull } = this.told(field, values);
    const others = (is: any) => (held.length > 0 ? [is(column, 'not in', held)] : []);

    return query.where((is) => (takesNull
      ? is.and([is(column, 'is not', null), ...others(is)])
      : is.or([is(column, 'is', null), ...others(is)])));
  }

  private told(field: string, values: readonly unknown[]): { held: unknown[]; takesNull: boolean } {
    const present = values.filter((value) => value !== null && value !== undefined);

    return { held: [...new Set(present)].map((value) => this.rows.sought(field, value)), takesNull: present.length < values.length };
  }
}
