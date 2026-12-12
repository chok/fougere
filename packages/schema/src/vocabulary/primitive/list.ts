import { Field, type Defaulted, type Shared } from '../../field/Field.js';
import { SchemaError } from '../../SchemaError.js';
import { Format } from '../../lib/Format.js';
import { admits, judgeOptions, type OptionsIn } from '../../field/Word.js';

const KEYS = { min: Format.count, max: Format.count };
const ADMITS = admits('list', KEYS);

export type ListOptions<T = unknown> = OptionsIn<typeof KEYS> & Shared<T[]>;

/**
 * A list of values of one shape.
 * Ex: `list(text(), { max: 5 })`.
 */
export function list<T, O extends ListOptions<T> = never>(field: Field<T>, opts?: O): Field<T[], Defaulted<O>> {
  judgeOptions('list', ADMITS, opts);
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
