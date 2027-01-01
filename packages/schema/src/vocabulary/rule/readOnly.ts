import type { Field } from '../../field/Field.js';
import { rule } from '../rule.js';
import { Boundary } from '../../axis/boundary/Boundary.js';

export interface ReadOnly {
  boundary: { in: 'closed' };
}

/**
 * Written by the server only: refused from a caller.
 * Ex: `readOnly(number())`.
 */
export const readOnly: <F extends Field>(field: F) => F & ReadOnly = rule(
  'readOnly',
  (field) => ({
    boundary: { ...Boundary.declaredBy(field), in: 'closed' },
  }),
);
