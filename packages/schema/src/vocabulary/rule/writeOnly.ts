import { vocabulary } from '../vocabulary.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { Field } from '../../field/Field.js';

/** Accepted in an input, never sent back. */
export const writeOnly: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = vocabulary(
  'writeOnly',
  (field) => ({
    boundary: Boundary.declared(field).declaring({ out: 'closed' }),
  }),
);
