import type { TypeNode } from './TypeNode.js';
import type { SchemaView } from '../SchemaView.js';
import type { ChangedInside } from './InsideTypes.js';
import type { Marked, FieldsOf, NotAnEntity } from './Marked.js';

/**
 * What a caller sends to change a row: the fields it may change, none required.
 * Ex: `update(id: Primary<Post>, patch: Update<Post>)`.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export type Update<E> = [FieldsOf<E>] extends [never] ? NotAnEntity :
  { [K in Exclude<keyof FieldsOf<E>, Marked<E, 'readOnly'> | Marked<E, 'immutable'>> & keyof E]?: ChangedInside<E[K]> };

/** `Update<Post>` in a `fronds.ts` written by hand. */
export function Update(entity: SchemaView): TypeNode {
  return { of: 'Update', args: [entity] };
}
