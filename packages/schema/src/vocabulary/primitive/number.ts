import { Field, type Default, type Shared } from '../../field/Field.js';
import { optionsOf } from '../../lib/optionsOf.js';

export interface NumberOptions extends Shared<number> {
  min?: number;
  max?: number;
  integer?: boolean;
}

export function number(opts: NumberOptions & Default<number>): Field<number, 'filled'>;
export function number(opts?: NumberOptions): Field<number>;
/** Ex: `number({ integer: true, min: 1 })`. */
export function number(opts?: NumberOptions): Field<number, any> {
  const { min, max, integer, ...shared } = optionsOf(opts);

  return new Field<number>({
    shape: { type: integer ? 'integer' : 'number', minimum: min, maximum: max },
  }).setShared(shared);
}
