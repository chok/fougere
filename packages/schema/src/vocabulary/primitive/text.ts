import {
  Field,
  type Default,
  type DefaultOptions,
  type FieldOptions,
} from '../../field/Field.js';
import type { StringFormat } from '../../axis/shape/StringFormat.js';

export interface TextOptions extends FieldOptions<string> {
  min?: number;
  max?: number;
  pattern?: string;
  format?: StringFormat;
}

export function text(opts: TextOptions & DefaultOptions<string>): Field<string> & Default;
export function text(opts?: TextOptions): Field<string>;
/** Ex: `text({ min: 1, max: 160 })`. */
export function text(opts?: TextOptions): Field<string> {
  return Field.create(opts, ({ min, max, pattern, format, ...options }) => ({
    shape: { type: 'string', minLength: min, maxLength: max, pattern, format },
    options,
  }));
}
