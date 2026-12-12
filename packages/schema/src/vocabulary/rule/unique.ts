import { vocabulary } from '../vocabulary.js';
import { Field } from '../../field/Field.js';

export const unique: <T, Marks extends string>(field: Field<T, Marks>) => Field<T, Marks> = vocabulary('unique', () => ({
  role: { unique: true },
}));
