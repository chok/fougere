import { Format } from '../../lib/Format.js';
import { primitive } from '../primitive.js';

/** Ex: `number({ integer: true, min: 1 })`. */
export const number = primitive<number>()('number', { type: 'number' }, {
  min: ['minimum', Format.number],
  max: ['maximum', Format.number],
  integer: ['type', Format.flag, (integer: boolean) => (integer ? 'integer' : 'number')],
});

export type NumberOptions = NonNullable<Parameters<typeof number>[0]>;
