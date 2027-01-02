import { rule, type Rule } from '../rule.js';
import { Boundary } from '../../axis/boundary/Boundary.js';

export interface ReadOnly {
  boundary: { in: 'closed' };
}

/**
 * Written by the server only: refused from a caller.
 * Ex: `readOnly(number())`.
 */
export const readOnly: Rule<ReadOnly> = rule('readOnly', (field) => ({
  boundary: { ...Boundary.declaredBy(field), in: 'closed' },
}));
