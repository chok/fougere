import { Field, type Default, type Shared } from '../../field/Field.js';
import { SchemaError } from '../../SchemaError.js';
import { optionsOf } from '../../lib/optionsOf.js';

export interface ListOptions<T = unknown> extends Shared<T[]> {
  min?: number;
  max?: number;
}

export function list<T>(field: Field<T>, opts: ListOptions<T> & Default<T[]>): Field<T[], 'filled'>;
export function list<T>(field: Field<T>, opts?: ListOptions<T>): Field<T[]>;

/**
 * A list of values of one kind.
 * Ex: `list(text(), { max: 5 })`.
 */
export function list<T>(field: Field<T>, opts?: ListOptions<T>): Field<T[], any> {
  const { min, max, ...shared } = optionsOf(opts);
  if (field.hasAxes())
    throw new SchemaError(
      'list() takes a value, not a rule. Put the rule on the list: unique(list(text())).',
    );

  return new Field<T[]>({
    shape: { type: 'array', items: field.shape, minItems: min, maxItems: max },
  }).setShared(shared);
}
