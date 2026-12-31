import { Field, type Default, type Shared } from '../../field/Field.js';
import { optionsOf } from '../../lib/optionsOf.js';
import { SchemaError } from '../../SchemaError.js';

export interface NumberOptions extends Shared<number> {
  min?: number;
  max?: number;
  integer?: boolean;
}

export function number(opts: NumberOptions & Default<number>): Field<number, 'filled'>;
export function number(opts?: NumberOptions): Field<number>;
/** Ex: `number({ integer: true, min: 1 })`. */
export function number(opts?: NumberOptions): Field<number, any> {
  const { min, max, integer = false, ...shared } = optionsOf(opts);
  if (typeof integer !== 'boolean') throw new SchemaError('integer must be a boolean');

  return new Field<number>({
    shape: { type: integer ? 'integer' : 'number', minimum: min, maximum: max },
  }).setShared(shared);
}
