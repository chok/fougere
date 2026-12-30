import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';
import { PrimitiveOptions } from '../PrimitiveOptions.js';

const OPTIONS = new PrimitiveOptions('updated', {}, PrimitiveOptions.DESCRIPTION);

/** The date a row last changed, set by the server. */
export function updated(opts?: Described): Field<Date, 'filled' | 'readOnly'> {
  OPTIONS.check(opts);

  return date(opts).with<Date, 'filled' | 'readOnly'>({ lifecycle: { create: 'now', update: 'now' } });
}
