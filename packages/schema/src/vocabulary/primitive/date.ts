import { Field, type Default, type DefaultOptions, type Described, type Shared } from '../../field/Field.js';

export function date(opts: Described & DefaultOptions<Date>): Field<Date> & Default;
export function date(opts?: Shared<Date>): Field<Date>;
/** A `Date` in the code, a text in JSON. */
export function date(opts?: Shared<Date>): Field<Date> {
  return Field.create(opts, (shared) => ({ shape: { type: 'string', format: 'date-time' }, shared }));
}
