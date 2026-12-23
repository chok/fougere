import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';
import { WordOptions } from '../../field/WordOptions.js';

const OPTIONS = new WordOptions('updated', {}, WordOptions.DESCRIPTION);

export function updated(opts?: Described): Field<Date, 'filled'> {
  OPTIONS.check(opts);

  return date(opts).with<Date, 'filled'>({ lifecycle: { create: 'now', update: 'now' } });
}
