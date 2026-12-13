import type { SchemaView, TypeNode } from '@fougere/schema';
/** What a subscriber accepts; what it answers reaches only an announcer that waits. */
export type Fact<T> = T;

/** `Fact<PostPublished>` as a value, in a `fronds.ts` written by hand. */
export function Fact(fact: SchemaView): TypeNode {
  return { of: 'Fact', args: [fact] };
}
