import type { Field } from '../../field/Field.js';
import { rule } from '../rule.js';

export interface Indexed {
  role: { index: true };
}

/**
 * Searched often: the database keeps an index.
 * Ex: `indexed(text())`.
 */
export const indexed: <F extends Field>(field: F) => F & Indexed = rule(
  'indexed',
  () => ({
    role: { index: true },
  }),
);
