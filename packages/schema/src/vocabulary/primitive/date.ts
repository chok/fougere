import { Field, type Described, type Shared } from '../../field/Field.js';
import { PrimitiveOptions } from '../PrimitiveOptions.js';

const OPTIONS = new PrimitiveOptions('date');

export function date(opts: Described & { default: Date }): Field<Date, 'filled'>;
export function date(opts?: Shared<Date>): Field<Date>;
/** A `Date` in the code, a text in JSON. */
export function date(opts?: Shared<Date>): Field<Date, any> {
  OPTIONS.check(opts);

  return new Field<Date>({ shape: { type: 'string', format: 'date-time' } }).setShared(opts);
}
