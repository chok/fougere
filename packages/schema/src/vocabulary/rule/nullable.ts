import { rule } from '../rule.js';
import { Shapes } from '../../axis/shape/Shape.js';
import type { Field } from '../../field/Field.js';

/**
 * May be `null`, and must still be sent.
 * Ex: `nullable(text())`.
 */
export const nullable: <T, Marks extends string>(field: Field<T, Marks>) => Field<T | null, Marks> = rule(
  'nullable',
  (field) => ({
    shape: Shapes.nullable(field.shape),
  }),
);
