import { rule } from '../rule.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { Field } from '../../field/Field.js';

/**
 * Written by the server only: refused from a caller.
 * Ex: `readOnly(number())`.
 */
export const readOnly: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks | 'readOnly'> = rule(
  'readOnly',
  (field) => ({
    boundary: Boundary.closing(field, 'in'),
  }),
);
