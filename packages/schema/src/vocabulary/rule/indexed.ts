import { vocabulary } from '../vocabulary.js';
import { Field } from '../../field/Field.js';

export const indexed: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = vocabulary('indexed', () => ({
  role: { index: true },
}));
