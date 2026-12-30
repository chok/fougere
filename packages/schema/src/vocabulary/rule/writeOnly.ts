import { rule } from '../rule.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { Field } from '../../field/Field.js';

/**
 * Sent by a caller, and never sent back.
 * Ex: `writeOnly(text())` for a password.
 */
export const writeOnly: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = rule(
  'writeOnly',
  (field) => ({
    boundary: Boundary.closing(field, 'out'),
  }),
);
