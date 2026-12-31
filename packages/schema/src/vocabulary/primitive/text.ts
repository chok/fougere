import { Field, type Described, type Shared } from '../../field/Field.js';
import { Format } from '../../lib/Format.js';
import type { StringFormat } from '../../axis/shape/StringFormat.js';
import { PrimitiveOptions, type OptionsIn } from '../PrimitiveOptions.js';

const KEYS = { min: Format.count, max: Format.count, pattern: Format.text, format: Format.text.as<StringFormat>() };
const OPTIONS = new PrimitiveOptions('text', KEYS);

export type TextOptions = OptionsIn<typeof KEYS> & Shared<string>;

export function text(opts: OptionsIn<typeof KEYS> & Described & { default: string }): Field<string, 'filled'>;
export function text(opts?: TextOptions): Field<string>;
/** Ex: `text({ min: 1, max: 160 })`. */
export function text(opts?: TextOptions): Field<string, any> {
  OPTIONS.check(opts);

  return new Field<string>({
    shape: { type: 'string', minLength: opts?.min, maxLength: opts?.max, pattern: opts?.pattern, format: opts?.format },
  }).setShared(opts);
}
