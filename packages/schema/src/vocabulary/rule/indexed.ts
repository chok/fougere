import { rule } from '../rule.js';
import { Field } from '../../field/Field.js';

/**
 * Searched often: the database keeps an index.
 * Ex: `indexed(text())`.
 */
export const indexed: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = rule('indexed', () => ({
  role: { index: true },
}));
