import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';

export interface Created {
  lifecycle: { create: 'now'; update: 'forbidden' };
}

/** The date a row is created, set by the server. */
export function created(opts?: Described): Field<Date> & Created {
  return Field.create(opts, (shared) => ({ shape: date().shape, lifecycle: { create: 'now', update: 'forbidden' }, shared }));
}
