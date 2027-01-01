import type { Field } from '../../field/Field.js';
import { rule } from '../rule.js';

export interface Immutable {
  lifecycle: { update: 'forbidden' };
}

/**
 * Written once, and refused in a change.
 * Ex: `immutable(text())`.
 */
export const immutable: <F extends Field>(field: F) => F & Immutable = rule(
  'immutable',
  () => ({
    lifecycle: { update: 'forbidden' },
  }),
);
