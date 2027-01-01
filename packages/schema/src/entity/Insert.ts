import type { StoredInside } from './InsideTypes.js';
import type { CollectionsOf, FieldsOf, OptionalOf, NotAnEntity } from './StatedFields.js';

type Stored<E> = Exclude<keyof FieldsOf<E>, CollectionsOf<E>>;

/**
 * What the server writes to store a row: every field, those a caller may not write included.
 *
 * Documented: [repositories](https://fougere.dev/docs/concepts/repository).
 */
export type Insert<E> = [FieldsOf<E>] extends [never]
  ? NotAnEntity
  : { [K in Exclude<Stored<E>, OptionalOf<E>> & keyof E]: StoredInside<E[K]> } & {
      [K in Extract<Stored<E>, OptionalOf<E>> & keyof E]?: StoredInside<E[K]>;
    };
