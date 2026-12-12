import type { Marked, FieldsOf, NotAnEntity } from './Marked.js';

type Stored<E> = Exclude<keyof FieldsOf<E>, Marked<E, 'collection'>>;

/**
 * What the server writes to store one row of `E`: every stored field, `readOnly` ones included, required unless filled.
 *
 * Documented: [repositories](https://fougere.dev/docs/concepts/repository).
 */
export type Insert<E> = [FieldsOf<E>] extends [never] ? NotAnEntity :
  & { [K in Exclude<Stored<E>, Marked<E, 'filled'>> & keyof E]: E[K] }
  & { [K in Extract<Stored<E>, Marked<E, 'filled'>> & keyof E]?: E[K] };
