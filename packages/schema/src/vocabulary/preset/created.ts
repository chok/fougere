import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';

/** The date a row is created, set by the server. */
export function created(opts?: Described): Field<Date, 'filled' | 'readOnly' | 'immutable'> {
  return date().with<Date, 'filled' | 'readOnly' | 'immutable'>({ lifecycle: { create: 'now', update: 'forbidden' } }).setShared(opts);
}
