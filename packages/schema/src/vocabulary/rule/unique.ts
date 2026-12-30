import { rule } from '../rule.js';
import { Field } from '../../field/Field.js';

export const unique: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = rule('unique', () => ({
  role: { unique: true },
}));
