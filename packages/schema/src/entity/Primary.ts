import type { TypeNode } from './TypeNode.js';
import type { SchemaView } from '../SchemaView.js';
import type { Marked } from './Marked.js';

/**
 * The key of an entity, whatever its name and its type.
 * Ex: `findById(id: Primary<Post>)`.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export type Primary<E> = E[Marked<E, 'primary'> & keyof E];

/** `Primary<Post>` in a `fronds.ts` written by hand. */
export function Primary(entity: SchemaView): TypeNode {
  return { of: 'Primary', args: [entity] };
}
