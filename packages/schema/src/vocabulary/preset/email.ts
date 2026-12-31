import type { Default, Field } from '../../field/Field.js';
import { text, type TextOptions } from '../primitive/text.js';

type EmailOptions = Omit<TextOptions, 'format'>;

export function email(opts: EmailOptions & Default<string>): Field<string, 'filled'>;
export function email(opts?: EmailOptions): Field<string>;
/** Ex: `email({ max: 120 })`. */
export function email(opts?: EmailOptions): Field<string, any> {
  return text({ ...opts, format: 'email' });
}
