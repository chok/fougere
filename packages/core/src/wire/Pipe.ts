import type { SchemaView, TypeNode } from '@fougere/schema';
/** The same fact before it is final: an op taking one answers what every subscriber then receives. */
export type Pipe<T> = T;

/** `Pipe<PostPublished>` as a value, in a `fronds.ts` written by hand. */
export function Pipe(fact: SchemaView): TypeNode {
  return { of: 'Pipe', args: [fact] };
}
