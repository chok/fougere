import { rule } from '../rule.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { Field } from '../../field/Field.js';

/** Refused in an input; the server writes it. */
export const readOnly: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks | 'readOnly'> = rule(
  'readOnly',
  (field) => ({
    boundary: Boundary.closing(field, 'in'),
  }),
);
