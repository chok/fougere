import { Field, type Described } from '../../field/Field.js';
import { date } from '../primitive/date.js';
import { DESCRIBED, admits, judgeOptions } from '../../field/Word.js';

const ADMITS = admits('updated', {}, DESCRIBED);

export function updated(opts?: Described): Field<Date, 'filled'> {
  judgeOptions('updated', ADMITS, opts);

  return date(opts).with<Date, 'filled'>({ lifecycle: { create: 'now', update: 'now' } });
}
