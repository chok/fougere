import type { Entity } from '../../entity/Entity.js';
import { Relation } from '../../axis/role/Relation.js';
import { Field, type Described } from '../../field/Field.js';
import { PrimitiveOptions } from '../PrimitiveOptions.js';

const OPTIONS = new PrimitiveOptions('many', {}, PrimitiveOptions.DESCRIPTION);

/**
 * The rows of another entity that point to this one.
 * Ex: `comments: many(() => Comment)`.
 */
export function many<E extends Entity>(
  target: E | (() => E),
  opts?: Described,
): Field<InstanceType<E>[], 'readOnly' | 'collection'> {
  OPTIONS.check(opts);

  return new Field<InstanceType<E>[], 'readOnly' | 'collection'>({
    shape: { type: 'array' },
    role: { relation: Relation.many(target) },
  }).setShared(opts);
}
