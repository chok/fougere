import { Field, type Defaulted, type FieldOptions } from '../../field/Field.js';
import { Shapes } from '../../axis/shape/Shape.js';
import { isObject } from '../../lib/utils.js';
import { SchemaError } from '../../SchemaError.js';

type Values = readonly [string, ...string[]] | readonly [number, ...number[]];

export function oneOf<const T extends Values>(...values: [...T]): Field<T[number]>;

export function oneOf<const T extends Values, O extends FieldOptions<T[number]>>(
  ...args: [...T, O]
): Field<T[number]> & Defaulted<O>;

/**
 * One value of a fixed choice.
 * Ex: `oneOf('draft', 'published', { default: 'draft' })`.
 */
export function oneOf<const T extends Values>(
  ...args: [...T] | [...T, FieldOptions<T[number]>]
): Field<T[number]> {
  const items: readonly unknown[] = args;
  const last = items.at(-1);

  const opts = isObject(last) ? last : undefined;
  const values = opts ? items.slice(0, -1) : items;

  const shape = Shapes.choice(values);
  if (!shape)
    throw new SchemaError(
      'oneOf() takes strings or numbers, then an optional object of options',
      { received: items },
    );

  return Field.create(opts, (options) => ({ shape, options }));
}
