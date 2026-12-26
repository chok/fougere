import type { SchemaView, TypeNode } from '@fougere/schema';
/** What a subscriber accepts; what it answers reaches only an announcer that waits. */
export type Event<T> = T;

/** `Event<PostPublished>` as a value, in a `fronds.ts` written by hand. */
export function Event(event: SchemaView): TypeNode {
  return { of: 'Event', args: [event] };
}
