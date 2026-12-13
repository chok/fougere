import type { TypeNode } from './TypeNode.js';
import type { SchemaView } from '../SchemaView.js';
import type { Marked, FieldsOf, NotAnEntity, SCHEMA } from './Marked.js';

type ServerWrites<E> = Exclude<Marked<E, 'readOnly'>, Marked<E, 'filled'> | Marked<E, 'collection'>>;

type Written<E> = Exclude<keyof FieldsOf<E>, Marked<E, 'readOnly'> | (Marked<E, 'primary'> & Marked<E, 'filled'>)>;

/**
 * What a caller writes to create one row of `E`: every field it may write, required unless it is filled for it.
 * Ex: an entity with a `readOnly` field nothing fills has none — `Create<E>` then names that field.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export type Create<E> = [FieldsOf<E>] extends [never] ? NotAnEntity : [ServerWrites<E>] extends [never]
  ? & { [K in Exclude<Written<E>, Marked<E, 'filled'>> & keyof E]: E[K] }
    & { [K in Extract<Written<E>, Marked<E, 'filled'>> & keyof E]?: E[K] }
    & { readonly [SCHEMA]?: [E, 'create'] }
  : `${ServerWrites<E> & string} is written by the server only: write create() yourself`;

/** `Create<Post>` as a value, in a `fronds.ts` written by hand. */
export function Create(entity: SchemaView): TypeNode {
  return { of: 'Create', args: [entity] };
}
