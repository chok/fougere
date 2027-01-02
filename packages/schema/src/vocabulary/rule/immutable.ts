import { rule, type Rule } from '../rule.js';

export interface Immutable {
  lifecycle: { update: 'forbidden' };
}

/**
 * Written once, and refused in a change.
 * Ex: `immutable(text())`.
 */
export const immutable: Rule<Immutable> = rule('immutable', () => ({
  lifecycle: { update: 'forbidden' },
}));
