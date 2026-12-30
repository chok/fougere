import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';
import { WordOptions } from '../WordOptions.js';

const OPTIONS = new WordOptions('updated', {}, WordOptions.DESCRIPTION);

/** The date a row last changed, set by the server. */
export function updated(opts?: Described): Field<Date, 'filled' | 'readOnly'> {
  OPTIONS.check(opts);

  return date(opts).with<Date, 'filled' | 'readOnly'>({ lifecycle: { create: 'now', update: 'now' } });
}
