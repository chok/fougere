import { rule } from '../rule.js';
import { Shapes } from '../../axis/shape/Shape.js';
import type { Field } from '../../field/Field.js';

/** Admits `null` and absence, and keeps a `create` rule already stated. */
export const optional: <T, Marks extends string>(field: Field<T, Marks>) => Field<T | null, Marks | 'filled'> = rule(
  'optional',
  (field) => ({
    shape: Shapes.nullable(field.shape),
    ...(field.lifecycle?.create === undefined
      ? { lifecycle: { create: 'optional' as const } }
      : {}),
  }),
);
