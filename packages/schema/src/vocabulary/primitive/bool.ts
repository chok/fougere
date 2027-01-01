import { Field, type Default, type Described, type Shared } from '../../field/Field.js';

export function bool(opts: Described & { default: boolean }): Field<boolean> & Default;
export function bool(opts?: Shared<boolean>): Field<boolean>;
/** Ex: `bool({ default: false })`. */
export function bool(opts?: Shared<boolean>): Field<boolean> {
  return Field.create(opts, (shared) => ({ shape: { type: 'boolean' }, shared }));
}
