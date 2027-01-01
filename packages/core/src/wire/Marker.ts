import type { SchemaView } from '@fougere/schema';
import type { InvocationContext } from './InvocationContext.js';

/**
 * What part of a request fills a parameter: its body, one value named after a field, or its list options.
 * Ex: `{ field: [Post, 'id'], designates: true }`.
 */
export type RequestPart =
  | { body: SchemaView }
  | { field: readonly [SchemaView, string]; designates?: true }
  | { listOptions: true };

/**
 * What core does with a type of a signature, where its default does not fit: an entity is the body, a primitive the URL.
 * Ex: `Markers.register('State', { value: () => new State(request.current()) })`.
 */
export interface Marker {
  /** The part of the request it is read from. */
  request?(...args: readonly SchemaView[]): RequestPart;
  /** What it is given, when no request carries it. */
  value?(context: InvocationContext): unknown;
  /** Its operation runs when its argument is announced, and no request calls it. */
  listens?: true;
  /** What an operation answering it answers. */
  answer?(...args: readonly SchemaView[]): {
    schema: SchemaView | undefined;
    cardinality: 'one' | 'many' | 'page';
  };
}
