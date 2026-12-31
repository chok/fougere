import { Field, type Described, type Shared } from '../../field/Field.js';
import { PrimitiveOptions } from '../PrimitiveOptions.js';

const OPTIONS = new PrimitiveOptions('bool');

export function bool(opts: Described & { default: boolean }): Field<boolean, 'filled'>;
export function bool(opts?: Shared<boolean>): Field<boolean>;
/** Ex: `bool({ default: false })`. */
export function bool(opts?: Shared<boolean>): Field<boolean, any> {
  OPTIONS.check(opts);

  return new Field<boolean>({ shape: { type: 'boolean' } }).setShared(opts);
}
