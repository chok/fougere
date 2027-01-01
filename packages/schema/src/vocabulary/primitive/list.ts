import {
  Field,
  type Default,
  type DefaultOptions,
  type FieldOptions,
  type ValueOf,
} from '../../field/Field.js';
import { SchemaError } from '../../SchemaError.js';

export interface ListOptions<T = unknown> extends FieldOptions<T[]> {
  min?: number;
  max?: number;
}

export function list<F extends Field>(
  field: F,
  opts: ListOptions<ValueOf<F>> & DefaultOptions<ValueOf<F>[]>,
): Field<ValueOf<F>[]> & Default;
export function list<F extends Field>(
  field: F,
  opts?: ListOptions<ValueOf<F>>,
): Field<ValueOf<F>[]>;

/**
 * A list of values of one kind.
 * Ex: `list(text(), { max: 5 })`.
 */
export function list<T>(field: Field<T>, opts?: ListOptions<T>): Field<T[]> {
  if (field.hasAxes())
    throw new SchemaError(
      'list() takes a value, not a rule. Put the rule on the list: unique(list(text())).',
    );

  return Field.create(opts, ({ min, max, ...options }) => ({
    shape: { type: 'array', items: field.shape, minItems: min, maxItems: max },
    options,
  }));
}
