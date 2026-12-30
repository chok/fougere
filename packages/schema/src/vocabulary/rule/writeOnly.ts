import { rule } from '../rule.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { Field } from '../../field/Field.js';

/** Accepted in an input, never sent back. */
export const writeOnly: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = rule(
  'writeOnly',
  (field) => ({
    boundary: Boundary.closing(field, 'out'),
  }),
);
