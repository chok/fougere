import {
  Field,
  type Default,
  type DefaultOptions,
  type Described,
  type FieldOptions,
} from '../../field/Field.js';

export function date(opts: Described & DefaultOptions<Date>): Field<Date> & Default;
export function date(opts?: FieldOptions<Date>): Field<Date>;
/** A `Date` in the code, a text in JSON. */
export function date(opts?: FieldOptions<Date>): Field<Date> {
  return Field.create(opts, (options) => ({
    shape: { type: 'string', format: 'date-time' },
    options,
  }));
}
