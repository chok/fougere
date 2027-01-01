import type { Entity } from '../../entity/Entity.js';
import { Relation } from '../../axis/role/Relation.js';
import { Field, type Described } from '../../field/Field.js';

export interface Many {
  role: { relation: { kind: 'many' } };
}

/**
 * The rows of another entity that point to this one.
 * Ex: `comments: many(() => Comment)`.
 */
export function many<E extends Entity>(
  target: E | (() => E),
  opts?: Described,
): Field<InstanceType<E>[]> & Many {
  return Field.create(opts, (options) => ({
    shape: { type: 'array' },
    role: { relation: Relation.many(target) },
    options,
  }));
}
