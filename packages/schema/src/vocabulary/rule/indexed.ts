import { rule, type Rule } from '../rule.js';

export interface Indexed {
  role: { index: true };
}

/**
 * Searched often: the database keeps an index.
 * Ex: `indexed(text())`.
 */
export const indexed: Rule<Indexed> = rule('indexed', () => ({
  role: { index: true },
}));
