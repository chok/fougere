import type { Default, Field } from '../../field/Field.js';
import { text, type TextOptions } from '../primitive/text.js';

type UrlOptions = Omit<TextOptions, 'format'>;

export function url(opts: UrlOptions & { default: string }): Field<string> & Default;
export function url(opts?: UrlOptions): Field<string>;
/** Ex: `url({ max: 120 })`. */
export function url(opts?: UrlOptions): Field<string> {
  return text({ ...opts, format: 'uri' });
}
