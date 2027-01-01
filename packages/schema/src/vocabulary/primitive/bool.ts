import {
  Field,
  type Default,
  type DefaultOptions,
  type Described,
  type FieldOptions,
} from '../../field/Field.js';

export function bool(opts: Described & DefaultOptions<boolean>): Field<boolean> & Default;
export function bool(opts?: FieldOptions<boolean>): Field<boolean>;
/** Ex: `bool({ default: false })`. */
export function bool(opts?: FieldOptions<boolean>): Field<boolean> {
  return Field.create(opts, (options) => ({ shape: { type: 'boolean' }, options }));
}
