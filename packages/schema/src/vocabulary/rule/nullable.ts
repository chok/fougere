import { rule } from '../rule.js';
import { Shapes } from '../../axis/shape/Shape.js';
import type { Field } from '../../field/Field.js';

export interface Nullable {
  shape: { type: readonly [unknown, 'null'] };
}

/**
 * May be `null`, and must still be sent.
 * Ex: `nullable(text())`.
 */
export const nullable: <F extends Field>(field: F) => F & Nullable = rule(
  'nullable',
  (field) => ({
    shape: Shapes.nullable(field.shape),
  }),
);
