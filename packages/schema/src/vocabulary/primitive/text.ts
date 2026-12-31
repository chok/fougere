import { Field, type Default, type Shared } from '../../field/Field.js';
import { optionsOf } from '../../lib/optionsOf.js';
import type { StringFormat } from '../../axis/shape/StringFormat.js';

export interface TextOptions extends Shared<string> {
  min?: number;
  max?: number;
  pattern?: string;
  format?: StringFormat;
}

export function text(opts: TextOptions & Default<string>): Field<string, 'filled'>;
export function text(opts?: TextOptions): Field<string>;
/** Ex: `text({ min: 1, max: 160 })`. */
export function text(opts?: TextOptions): Field<string, any> {
  const { min, max, pattern, format, ...shared } = optionsOf(opts);

  return new Field<string>({
    shape: { type: 'string', minLength: min, maxLength: max, pattern, format },
  }).setShared(shared);
}
