import type { TypeNode } from './TypeNode.js';
import type { SchemaView } from '../SchemaView.js';
import type { SentInside } from './InsideTypes.js';
import type {
  ReadOnlyOf,
  CollectionsOf,
  FieldsOf,
  OptionalOf,
  KeyOf,
  NotAnEntity,
} from './StatedFields.js';

type ServerWrites<E> = Exclude<ReadOnlyOf<E>, OptionalOf<E> | CollectionsOf<E>>;

type Written<E> = Exclude<keyof FieldsOf<E>, ReadOnlyOf<E> | (KeyOf<E> & OptionalOf<E>)>;

/**
 * What a caller sends to create a row: the fields it may write.
 * Ex: `create(input: Create<Post>)`.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export type Create<E> = [FieldsOf<E>] extends [never]
  ? NotAnEntity
  : [ServerWrites<E>] extends [never]
    ? { [K in Exclude<Written<E>, OptionalOf<E>> & keyof E]: SentInside<E[K]> } & {
        [K in Extract<Written<E>, OptionalOf<E>> & keyof E]?: SentInside<E[K]>;
      }
    : `${ServerWrites<E> & string} is written by the server only: write create() yourself`;

/** `Create<Post>` in a `fronds.ts` written by hand. */
export function Create(entity: SchemaView): TypeNode {
  return { of: 'Create', args: [entity] };
}
