import { Field, type Default, type Described, type Shared } from '../../field/Field.js';

export function bool(opts: Described & Default<boolean>): Field<boolean, 'filled'>;
export function bool(opts?: Shared<boolean>): Field<boolean>;
/** Ex: `bool({ default: false })`. */
export function bool(opts?: Shared<boolean>): Field<boolean, any> {
  return new Field<boolean>({ shape: { type: 'boolean' } }).setShared(opts);
}
