import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';

/** The date a row is created, set by the server. */
export function created(opts?: Described): Field<Date, 'filled' | 'readOnly' | 'immutable'> {
  return Field.create(opts, (shared) => ({ shape: date().shape, lifecycle: { create: 'now', update: 'forbidden' }, shared }));
}
