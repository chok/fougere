import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';

export interface Updated {
  lifecycle: { create: 'now'; update: 'now' };
}

/** The date a row last changed, set by the server. */
export function updated(opts?: Described): Field<Date> & Updated {
  return Field.create(opts, (options) => ({
    shape: date().shape,
    lifecycle: { create: 'now', update: 'now' },
    options,
  }));
}
