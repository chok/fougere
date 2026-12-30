import { rule } from '../rule.js';
import { Field } from '../../field/Field.js';

/**
 * Written once, and refused in a change.
 * Ex: `immutable(text())`.
 */
export const immutable: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks | 'immutable'> = rule(
  'immutable',
  () => ({
    lifecycle: { update: 'forbidden' },
  }),
);
