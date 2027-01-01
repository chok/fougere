import {
  Field,
  type Default,
  type DefaultOptions,
  type FieldOptions,
} from '../../field/Field.js';
import { SchemaError } from '../../SchemaError.js';

export interface NumberOptions extends FieldOptions<number> {
  min?: number;
  max?: number;
  integer?: boolean;
}

export function number(
  opts: NumberOptions & DefaultOptions<number>,
): Field<number> & Default;
export function number(opts?: NumberOptions): Field<number>;
/** Ex: `number({ integer: true, min: 1 })`. */
export function number(opts?: NumberOptions): Field<number> {
  return Field.create(opts, ({ min, max, integer = false, ...options }) => {
    if (typeof integer !== 'boolean') throw new SchemaError('integer must be a boolean');

    return {
      shape: { type: integer ? 'integer' : 'number', minimum: min, maximum: max },
      options,
    };
  });
}
