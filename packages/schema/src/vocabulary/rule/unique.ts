import { rule } from '../rule.js';
import { Field } from '../../field/Field.js';

/**
 * Two rows may not have the same value.
 * Ex: `unique(email())`.
 */
export const unique: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = rule('unique', () => ({
  role: { unique: true },
}));
