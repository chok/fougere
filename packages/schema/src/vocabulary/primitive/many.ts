import type { Entity } from '../../entity/Entity.js';
import { Relation } from '../../axis/role/Relation.js';
import { Field, type Described } from '../../field/Field.js';
import { DESCRIBED, admits, judgeOptions } from '../../field/Word.js';

const ADMITS = admits('many', {}, DESCRIBED);

/** The rows of another entity that point at this one. */
export function many<E extends Entity>(
  target: E | (() => E),
  opts?: Described,
): Field<InstanceType<E>[], 'readOnly' | 'collection'> {
  judgeOptions('many', ADMITS, opts);

  return new Field<InstanceType<E>[], 'readOnly' | 'collection'>({
    shape: { type: 'array' },
    role: { relation: Relation.many(target) },
  }).setShared(opts);
}
