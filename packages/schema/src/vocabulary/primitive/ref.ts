import type { Entity } from '../../entity/Entity.js';
import { Relation, type OnDelete } from '../../axis/role/Relation.js';
import { Field, type Shared } from '../../field/Field.js';
import { optionsOf } from '../../lib/optionsOf.js';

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
  const { onDelete, ...shared } = optionsOf(opts);

  return new Field<string>({
    shape: { type: 'string' },
    role: { relation: Relation.one(target, onDelete) },
  }).setShared(shared);
}
