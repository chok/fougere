import type { StoredInside } from './InsideTypes.js';
import type { Marked, FieldsOf, NotAnEntity } from './Marked.js';

type Stored<E> = Exclude<keyof FieldsOf<E>, Marked<E, 'collection'>>;

/**
 * What the server writes to store a row: every field, those a caller may not write included.
 *
 * Documented: [repositories](https://fougere.dev/docs/concepts/repository).
 */
export type Insert<E> = [FieldsOf<E>] extends [never] ? NotAnEntity :
  & { [K in Exclude<Stored<E>, Marked<E, 'filled'>> & keyof E]: StoredInside<E[K]> }
  & { [K in Extract<Stored<E>, Marked<E, 'filled'>> & keyof E]?: StoredInside<E[K]> };
