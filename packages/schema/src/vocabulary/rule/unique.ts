import type { Field } from '../../field/Field.js';
import { rule } from '../rule.js';

export interface Unique {
  role: { unique: true };
}

/**
 * Two rows may not have the same value.
 * Ex: `unique(email())`.
 */
export const unique: <F extends Field>(field: F) => F & Unique = rule('unique', () => ({
  role: { unique: true },
}));
