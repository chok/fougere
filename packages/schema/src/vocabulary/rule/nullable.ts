import { rule, type Rule } from '../rule.js';
import { Shapes } from '../../axis/shape/Shape.js';

export interface Nullable {
  shape: { type: readonly [unknown, 'null'] };
}

/**
 * May be `null`, and must still be sent.
 * Ex: `nullable(text())`.
 */
export const nullable: Rule<Nullable> = rule('nullable', (field) => ({
  shape: Shapes.nullable(field.shape),
}));
