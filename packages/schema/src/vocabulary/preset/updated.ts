import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';

/** The date a row last changed, set by the server. */
export function updated(opts?: Described): Field<Date, 'filled' | 'readOnly'> {
  return date().with<Date, 'filled' | 'readOnly'>({ lifecycle: { create: 'now', update: 'now' } }).setShared(opts);
}
