import { rule, type Rule } from '../rule.js';

export interface Unique {
  role: { unique: true };
}

/**
 * Two rows may not have the same value.
 * Ex: `unique(email())`.
 */
export const unique: Rule<Unique> = rule('unique', () => ({
  role: { unique: true },
}));
