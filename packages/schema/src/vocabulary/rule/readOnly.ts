import { vocabulary } from '../vocabulary.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { Field } from '../../field/Field.js';

/** Refused in an input; the server writes it. */
export const readOnly: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks | 'readOnly'> = vocabulary(
  'readOnly',
  (field) => ({
    boundary: Boundary.declared(field).declaring({ in: 'closed' }),
  }),
);
