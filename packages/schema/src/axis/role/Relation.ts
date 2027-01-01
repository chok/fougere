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
    return {
      to: Relation.to(target),
      kind: 'one',
      ...(onDelete === undefined ? {} : { onDelete }),
    };
  },

  many(target: Entity | (() => Entity)): Relation & { kind: 'many' } {
    return { to: Relation.to(target), kind: 'many' };
  },

  to(target: Entity | (() => Entity)): () => Entity {
    return 'getFields' in target ? () => target : target;
  },
};
