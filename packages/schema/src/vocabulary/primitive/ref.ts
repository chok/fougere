import type { Entity } from '../../entity/Entity.js';
import { ON_DELETE, Relation } from '../../axis/role/Relation.js';
import { Field, type Shared } from '../../field/Field.js';
import { Format } from '../../lib/Format.js';
import type { OptionsIn } from '../primitive.js';
import { PrimitiveOptions } from '../PrimitiveOptions.js';

const KEYS = { onDelete: Format.tokens(ON_DELETE) };
const OPTIONS = new PrimitiveOptions('ref', KEYS);

export type RefOptions = OptionsIn<typeof KEYS> & Shared<string>;

/**
 * Points to a row of another entity.
 * Ex: `authorId: ref(User, { onDelete: 'cascade' })`.
 */
export function ref<E extends Entity>(
  target: E | (() => E),
  opts?: RefOptions,
): Field<string> {
  OPTIONS.check(opts);

  return new Field<string>({
    shape: { type: 'string' },
    role: { relation: Relation.one(target, opts?.onDelete) },
  }).setShared(opts);
}
