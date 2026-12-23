import { Field, type Defaulted, type Shared } from '../../field/Field.js';
import type { Shape } from '../../axis/shape/Shape.js';
import { isArrayOf, isObject } from '../../lib/utils.js';
import { SchemaError } from '../../SchemaError.js';
import { WordOptions } from '../../field/WordOptions.js';

const OPTIONS = new WordOptions('oneOf');

type Values = readonly [string, ...string[]] | readonly [number, ...number[]];

export function oneOf<const T extends Values>(...values: [...T]): Field<T[number]>;

export function oneOf<const T extends Values, O extends Shared<T[number]>>(
  ...args: [...T, O]
): Field<T[number], Defaulted<O>>;

/**
 * One of a fixed set of strings or numbers.
 * Ex: `oneOf('draft', 'published', { default: 'draft' })`.
 */
export function oneOf<const T extends Values>(
  ...args: [...T] | [...T, Shared<T[number]>]
): Field<T[number]> {
  const items: readonly unknown[] = args;
  const last = items.at(-1);

  const opts = isObject(last) ? last : undefined;
  const values = opts ? items.slice(0, -1) : items;

  const shape = shapeOf(values);
  if (!shape)
    throw new SchemaError(
      'oneOf() takes strings or numbers, then an optional object of options', { received: items },
    );

  OPTIONS.check(opts);

  return new Field<T[number]>({ shape }).setShared(opts);
}

function shapeOf(values: readonly unknown[]): Shape | undefined {
  if (values.length === 0) return undefined;
  if (isArrayOf(values, (value) => typeof value === 'string')) return { type: 'string', enum: values };
  if (isArrayOf(values, (value) => typeof value === 'number'))
    return { type: values.every(Number.isInteger) ? 'integer' : 'number', enum: values };

  return undefined;
}
