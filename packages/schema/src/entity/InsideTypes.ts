import type { FieldsOf, Marked } from './Marked.js';

type Written<E> = Exclude<keyof FieldsOf<E>, Marked<E, 'collection'>>;
type Given<E, Name> =
  & { [K in Exclude<Name, Marked<E, 'filled'>> & keyof E]: E[K] }
  & { [K in Extract<Name, Marked<E, 'filled'>> & keyof E]?: E[K] };

/** A value a caller sends: an entity inside it goes without what the server writes. */
export type SentInside<T> = T extends readonly (infer Item)[] ? SentInside<Item>[]
  : [FieldsOf<T>] extends [never] ? T
  : { [K in keyof Given<T, Exclude<Written<T>, Marked<T, 'readOnly'>>>]: SentInside<Given<T, Exclude<Written<T>, Marked<T, 'readOnly'>>>[K]> };

/** A value a caller sends in a change: an entity inside it that is there, told by its key, may be sent in part. */
export type ChangedInside<T> = T extends readonly (infer Item)[] ? ChangedInside<Item>[]
  : [FieldsOf<T>] extends [never] ? T
  : SentInside<T> | ([Marked<T, 'primary'>] extends [never] ? never : InPart<T, Marked<T, 'primary'> & keyof T>);

type InPart<T, Key extends keyof T> =
  & { [K in Key]: T[K] }
  & { [K in Exclude<Marked<T, 'immutable'>, Key> & keyof T]?: never }
  & { [K in Exclude<Written<T>, Key | Marked<T, 'readOnly'> | Marked<T, 'immutable'>> & keyof T]?: ChangedInside<T[K]> };

/** A value the server writes: an entity inside it may leave out what is filled. */
export type StoredInside<T> = T extends readonly (infer Item)[] ? StoredInside<Item>[]
  : [FieldsOf<T>] extends [never] ? T
  : { [K in keyof Given<T, Written<T>>]: StoredInside<Given<T, Written<T>>[K]> };
