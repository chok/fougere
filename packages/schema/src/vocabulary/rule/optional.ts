import { rule } from '../rule.js';
import { Shapes } from '../../axis/shape/Shape.js';
import type { Field } from '../../field/Field.js';
import type { Nullable } from './nullable.js';

export interface Optional extends Nullable {
  lifecycle: { create: unknown };
}

/**
 * May be `null`, or left out.
 * Ex: `optional(text())`.
 */
export const optional: <F extends Field>(field: F) => F & Optional = rule(
  'optional',
  (field) => ({
    shape: Shapes.nullable(field.shape),
    lifecycle: { create: field.lifecycle?.create ?? 'optional' },
  }),
);
