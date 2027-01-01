import type { Field } from '../../field/Field.js';
import { rule } from '../rule.js';
import { Boundary } from '../../axis/boundary/Boundary.js';

export interface WriteOnly {
  boundary: { out: 'closed' };
}

/**
 * Sent by a caller, and never sent back.
 * Ex: `writeOnly(text())` for a password.
 */
export const writeOnly: <F extends Field>(field: F) => F & WriteOnly = rule(
  'writeOnly',
  (field) => ({
    boundary: { ...Boundary.declaredBy(field), out: 'closed' },
  }),
);
