import type { Marked, SCHEMA } from './Marked.js';

/**
 * The value that designates one row of `E`, whatever its primary field is named.
 * Ex: `findById(id: Primary<Link>)` reads a `code` when `Link` keys on `code`.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export type Primary<E> = E[Marked<E, 'primary'> & keyof E] & { readonly [SCHEMA]?: [E, 'primary', Marked<E, 'primary'>] };
