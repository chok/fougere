import type { Shape } from '@fougere/schema';
import { sql, type Expression, type SqlBool } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { Bounds } from './Bounds.js';

/** The `CHECK` of a column: what its shape bounds, judged by the engine. */
export class Check {
  private static readonly NUMBERS = ['minLength', 'maxLength', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum'] as const;

  private readonly column;

  constructor(name: string, private readonly nullable: boolean, private readonly bounds: Bounds, private readonly dialect: Dialect) {
    this.column = sql.ref(name);
  }

  /** What a shape bounds, `undefined` when nothing. */
  static boundsOf(shape: Shape | undefined): Bounds | undefined {
    const { enum: choices, const: only } = shape ?? {};
    const listed = typeof only === 'string' || typeof only === 'number' ? [only] : choices as Bounds['enum'];
    const numbers = Check.NUMBERS.flatMap((key) => (typeof shape?.[key] === 'number' ? [[key, shape[key]] as const] : []));
    if (!listed?.length && numbers.length === 0) return undefined;

    return { ...(listed?.length && { enum: listed }), ...Object.fromEntries(numbers) };
  }

  expression(): Expression<SqlBool> {
    const all = this.terms().reduce((left, right) => sql<SqlBool>`${left} and ${right}`);

    return this.nullable ? sql<SqlBool>`${this.column} is null or (${all})` : all;
  }

  private terms(): Expression<SqlBool>[] {
    const { column, bounds } = this;
    const length = this.dialect.textLength(column);

    return [
      ...(bounds.enum ? [sql<SqlBool>`${column} in (${sql.join(bounds.enum.map((value) => sql.lit(value)))})`] : []),
      ...this.compared(length, '>=', bounds.minLength),
      ...this.compared(length, '<=', bounds.maxLength),
      ...this.compared(column, '>=', bounds.minimum),
      ...this.compared(column, '<=', bounds.maximum),
      ...this.compared(column, '>', bounds.exclusiveMinimum),
      ...this.compared(column, '<', bounds.exclusiveMaximum),
    ];
  }

  private compared(value: Expression<unknown>, operator: '>=' | '<=' | '>' | '<', bound: number | undefined): Expression<SqlBool>[] {
    return bound === undefined ? [] : [sql<SqlBool>`${value} ${sql.raw(operator)} ${sql.lit(bound)}`];
  }
}
