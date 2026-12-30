import { Field, type Described, type Shared } from '../../field/Field.js';
import { SchemaError } from '../../SchemaError.js';
import { Format } from '../../lib/Format.js';
import type { OptionsIn } from '../primitive.js';
import { PrimitiveOptions } from '../PrimitiveOptions.js';

const KEYS = { min: Format.count, max: Format.count };
const OPTIONS = new PrimitiveOptions('list', KEYS);

export type ListOptions<T = unknown> = OptionsIn<typeof KEYS> & Shared<T[]>;

export function list<T>(field: Field<T>, opts: OptionsIn<typeof KEYS> & Described & { default: T[] }): Field<T[], 'filled'>;
export function list<T>(field: Field<T>, opts?: ListOptions<T>): Field<T[]>;

/**
 * A list of values of one kind.
 * Ex: `list(text(), { max: 5 })`.
 */
export function list<T>(field: Field<T>, opts?: ListOptions<T>): Field<T[], any> {
  OPTIONS.check(opts);
  if (field.hasAxes())
    throw new SchemaError(
      'list() takes a value, not a rule. Put the rule on the list: unique(list(text())).',
    );

  return new Field<T[]>({
    shape: {
      type: 'array',
      items: field.shape,
      minItems: opts?.min,
      maxItems: opts?.max,
    },
  }).setShared(opts);
}
