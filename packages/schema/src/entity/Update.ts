import type { Marked, FieldsOf, NotAnEntity, SCHEMA } from './Marked.js';

/**
 * What a caller writes to change one row of `E`: every field it may still change, none required.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export type Update<E> = [FieldsOf<E>] extends [never] ? NotAnEntity :
  & { [K in Exclude<keyof FieldsOf<E>, Marked<E, 'readOnly'> | Marked<E, 'immutable'>> & keyof E]?: E[K] }
  & { readonly [SCHEMA]?: [E, 'update'] };
