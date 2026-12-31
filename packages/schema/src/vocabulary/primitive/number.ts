import { Field, type Described, type Shared } from '../../field/Field.js';
import { Format } from '../../lib/Format.js';
import { PrimitiveOptions, type OptionsIn } from '../PrimitiveOptions.js';

const KEYS = { min: Format.number, max: Format.number, integer: Format.flag };
const OPTIONS = new PrimitiveOptions('number', KEYS);

export type NumberOptions = OptionsIn<typeof KEYS> & Shared<number>;

export function number(opts: OptionsIn<typeof KEYS> & Described & { default: number }): Field<number, 'filled'>;
export function number(opts?: NumberOptions): Field<number>;
/** Ex: `number({ integer: true, min: 1 })`. */
export function number(opts?: NumberOptions): Field<number, any> {
  OPTIONS.check(opts);

  return new Field<number>({
    shape: { type: opts?.integer ? 'integer' : 'number', minimum: opts?.min, maximum: opts?.max },
  }).setShared(opts);
}
