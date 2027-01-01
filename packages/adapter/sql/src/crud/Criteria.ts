import { Criterion } from '@fougere/core/contract';
import { sql, type RawBuilder } from 'kysely';
import { Slices } from './Slices.js';
import type { RowMapping } from './RowMapping.js';

/** A Kysely query taking a `where`, whatever it reads or writes. */
export interface FilterableQuery<Query> {
  where(column: string, operator: string, value: unknown): Query;
  where(expression: RawBuilder<unknown> | ((builder: any) => unknown)): Query;
}

/** What `findBy({ email })` and `list({ where })` ask of the rows. */
export class Criteria {
  private static readonly OPERATORS = { gte: '>=', lte: '<=', gt: '>', lt: '<' } as const;

  constructor(
    private readonly rows: RowMapping,
    private readonly criteria: Record<string, unknown>,
    /** How many values one statement may bind. */
    private readonly maxBindings: number,
  ) {}

  apply<Query extends FilterableQuery<Query>>(query: Query): Query {
    return Object.entries(this.criteria).reduce((filtered, [field, value]) => {
      const criterion = Criterion.in(this.rows.fields[field], value);
      if (criterion) return this.whereCompares(filtered, field, criterion);

      return this.whereIn(filtered, field, Array.isArray(value) ? value : [value]);
    }, query);
  }

  /** The same criteria as several, when one lists more values than a statement binds. */
  split(): Criteria[] {
    const [oversizedList, ...others] = this.oversizedLists();
    if (!oversizedList) return [this];
    if (others.length > 0) {
      throw new Error(
        `${this.rows.table.name}: ${[oversizedList, ...others].map(([field]) => `\`${field}\``).join(' and ')} each have more than ` +
          `${this.maxBindings} values. Split one of them yourself before the call.`,
      );
    }
    const [field, values] = oversizedList;

    return Slices.cut([...values], this.maxBindings).map(
      (slice) =>
        new Criteria(this.rows, { ...this.criteria, [field]: slice }, this.maxBindings),
    );
  }

  /** Refuses a list of values one page cannot be asked with. */
  refuseOversized(method: string): void {
    for (const [field, values] of this.oversizedLists()) {
      throw new Error(
        `${this.rows.table.name}.${method}(): \`${field}\` has ${values.size} values, more than the ${this.maxBindings} ` +
          `this database accepts in one query. Use \`findAllByKeys('${field}', keys)\`, which splits them.`,
      );
    }
  }

  private oversizedLists(): [string, Set<unknown>][] {
    return Object.entries(this.criteria)
      .flatMap(([field, value]) =>
        Array.isArray(value) ? [[field, new Set(value)] as [string, Set<unknown>]] : [],
      )
      .filter(([, values]) => values.size > this.maxBindings);
  }

  private whereCompares<Query extends FilterableQuery<Query>>(
    query: Query,
    field: string,
    criterion: Criterion,
  ): Query {
    const column = this.rows.column(field);
    const filterValue = (value: unknown) => this.rows.filterValue(field, value);

    return criterion.entries.reduce((filtered, [name, value]) => {
      switch (name) {
        case 'gte':
        case 'lte':
        case 'gt':
        case 'lt':
          return filtered.where(column, Criteria.OPERATORS[name], filterValue(value));
        case 'ne':
          return this.whereNotIn(filtered, field, [value]);
        case 'notIn':
          return this.whereNotIn(filtered, field, value as readonly unknown[]);
        case 'contains':
          return filtered.where(
            sql`${sql.ref(column)} like ${`%${String(value).replace(/[!%_]/g, '!$&')}%`} escape '!'`,
          );
        case 'isNull':
          return filtered.where(column, value ? 'is' : 'is not', null);
        case 'between': {
          const [low, high] = value as [unknown, unknown];

          return filtered
            .where(column, '>=', filterValue(low))
            .where(column, '<=', filterValue(high));
        }
      }
    }, query);
  }

  /** The rows holding one of these values, `null` read as a value as JavaScript does. */
  private whereIn<Query extends FilterableQuery<Query>>(
    query: Query,
    field: string,
    values: readonly unknown[],
  ): Query {
    const column = this.rows.column(field);
    const { filterValues, includesNull } = this.separateNull(field, values);

    return query.where((is) =>
      is.or([
        ...(filterValues.length > 0 ? [is(column, 'in', filterValues)] : []),
        ...(includesNull ? [is(column, 'is', null)] : []),
      ]),
    );
  }

  private whereNotIn<Query extends FilterableQuery<Query>>(
    query: Query,
    field: string,
    values: readonly unknown[],
  ): Query {
    if (values.length === 0) return query;
    const column = this.rows.column(field);
    const { filterValues, includesNull } = this.separateNull(field, values);
    const others = (is: any) =>
      filterValues.length > 0 ? [is(column, 'not in', filterValues)] : [];

    return query.where((is) =>
      includesNull
        ? is.and([is(column, 'is not', null), ...others(is)])
        : is.or([is(column, 'is', null), ...others(is)]),
    );
  }

  private separateNull(
    field: string,
    values: readonly unknown[],
  ): { filterValues: unknown[]; includesNull: boolean } {
    const present = values.filter((value) => value !== null && value !== undefined);

    return {
      filterValues: [...new Set(present)].map((value) =>
        this.rows.filterValue(field, value),
      ),
      includesNull: present.length < values.length,
    };
  }
}
