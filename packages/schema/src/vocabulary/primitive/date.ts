import { Field, type Default, type Described, type Shared } from '../../field/Field.js';

export function date(opts: Described & Default<Date>): Field<Date, 'filled'>;
export function date(opts?: Shared<Date>): Field<Date>;
/** A `Date` in the code, a text in JSON. */
export function date(opts?: Shared<Date>): Field<Date, any> {
  return Field.create(opts, (shared) => ({ shape: { type: 'string', format: 'date-time' }, shared }));
}
