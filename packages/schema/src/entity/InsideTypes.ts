import type {
  ReadOnlyOf,
  CollectionsOf,
  FieldsOf,
  OptionalOf,
  KeyOf,
  ImmutableOf,
} from './StatedFields.js';

type Written<E> = Exclude<keyof FieldsOf<E>, CollectionsOf<E>>;
type Given<E, Name> = { [K in Exclude<Name, OptionalOf<E>> & keyof E]: E[K] } & {
  [K in Extract<Name, OptionalOf<E>> & keyof E]?: E[K];
};

export type SentInside<T> = T extends readonly (infer Item)[]
  ? SentInside<Item>[]
  : [FieldsOf<T>] extends [never]
    ? T
    : {
        [K in keyof Given<T, Exclude<Written<T>, ReadOnlyOf<T>>>]: SentInside<
          Given<T, Exclude<Written<T>, ReadOnlyOf<T>>>[K]
        >;
      };

export type ChangedInside<T> = T extends readonly (infer Item)[]
  ? ChangedInside<Item>[]
  : [FieldsOf<T>] extends [never]
    ? T
    :
        | SentInside<T>
        | ([KeyOf<T>] extends [never] ? never : InPart<T, KeyOf<T> & keyof T>);

type InPart<T, Key extends keyof T> = { [K in Key]: T[K] } & {
  [K in Exclude<ImmutableOf<T>, Key> & keyof T]?: never;
} & {
  [K in Exclude<Written<T>, Key | ReadOnlyOf<T> | ImmutableOf<T>> &
    keyof T]?: ChangedInside<T[K]>;
};

export type StoredInside<T> = T extends readonly (infer Item)[]
  ? StoredInside<Item>[]
  : [FieldsOf<T>] extends [never]
    ? T
    : { [K in keyof Given<T, Written<T>>]: StoredInside<Given<T, Written<T>>[K]> };
