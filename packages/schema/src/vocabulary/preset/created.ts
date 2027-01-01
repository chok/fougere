import type { Described, Field } from '../../field/Field.js';
import { date } from '../primitive/date.js';

export interface Created {
  lifecycle: { create: 'now'; update: 'forbidden' };
}

/** The date a row is created, set by the server. */
export function created(opts?: Described): Field<Date> & Created {
  return date(opts).withRule('created', {
    lifecycle: { create: 'now', update: 'forbidden' },
  });
}
