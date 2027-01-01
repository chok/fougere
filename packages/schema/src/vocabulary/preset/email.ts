import type { Default, DefaultOptions, Field } from '../../field/Field.js';
import { text, type TextOptions } from '../primitive/text.js';

type EmailOptions = Omit<TextOptions, 'format'>;

export function email(
  opts: EmailOptions & DefaultOptions<string>,
): Field<string> & Default;
export function email(opts?: EmailOptions): Field<string>;
/** Ex: `email({ max: 120 })`. */
export function email(opts?: EmailOptions): Field<string> {
  return text({ ...opts, format: 'email' });
}
