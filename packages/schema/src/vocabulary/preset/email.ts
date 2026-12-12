import { text, type TextOptions } from '../primitive/text.js';
import type { Defaulted, Field } from '../../field/Field.js';

export function email<O extends Omit<TextOptions, 'format'> = never>(opts?: O): Field<string, Defaulted<O>> {
  return text({ ...opts, format: 'email' });
}
