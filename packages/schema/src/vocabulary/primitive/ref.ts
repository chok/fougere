import type { Entity } from '../../entity/Entity.js';
import { Relation, type OnDelete } from '../../axis/role/Relation.js';
import { Field, type Shared } from '../../field/Field.js';

export interface RefOptions extends Shared<string> {
  onDelete?: OnDelete;
}

/**
 * Points to a row of another entity.
 * Ex: `authorId: ref(User, { onDelete: 'cascade' })`.
 */
export function ref<E extends Entity>(
  target: E | (() => E),
  opts?: RefOptions,
): Field<string> {
  return Field.create(opts, ({ onDelete, ...shared }) => ({
    shape: { type: 'string' },
    role: { relation: Relation.one(target, onDelete) },
    shared,
  }));
}
