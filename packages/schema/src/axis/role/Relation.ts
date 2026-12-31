import type { Entity } from '../../entity/Entity.js';
import type { RoleRules } from './Role.js';

export const RELATION_KINDS = ['one', 'many'] as const;

export const ON_DELETE = ['cascade', 'restrict', 'set null'] as const;

/** What happens to the rows that point to a deleted one. */
export type OnDelete = (typeof ON_DELETE)[number];

export type Relation = NonNullable<RoleRules['relation']>;

/** Builds what `ref()` and `many()` write on a field. */
export const Relation = {
  one(target: Entity | (() => Entity), onDelete?: OnDelete): Relation {
    return { to: normalizeTarget(target), kind: 'one', ...(onDelete === undefined ? {} : { onDelete }) };
  },

  many(target: Entity | (() => Entity)): Relation {
    return { to: normalizeTarget(target), kind: 'many' };
  },
};

function normalizeTarget<E extends Entity>(target: E | (() => E)): () => E {
  return 'getFields' in target ? () => target as E : (target as () => E);
}
