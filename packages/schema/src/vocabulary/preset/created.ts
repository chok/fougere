import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';
import { WordOptions } from '../WordOptions.js';

const OPTIONS = new WordOptions('created', {}, WordOptions.DESCRIPTION);

/** The date a row is created, set by the server. */
export function created(opts?: Described): Field<Date, 'filled' | 'readOnly' | 'immutable'> {
  OPTIONS.check(opts);

  return date(opts).with({
    lifecycle: { create: 'now', update: 'forbidden' },
  });
}
