import { rule } from '../rule.js';
import { Field } from '../../field/Field.js';

export const indexed: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = rule('indexed', () => ({
  role: { index: true },
}));
