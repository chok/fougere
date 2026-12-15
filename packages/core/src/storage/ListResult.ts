import type { SchemaView, TypeNode } from '@fougere/schema';
import type { listed } from '../wire/Listed.js';

/** What `list()` answers: an array carrying what the storage said about the rest of the rows. */
export interface ListResult<T> extends Array<T> {
  readonly [listed]?: true;
  /** Total number of matching records (only set when count: true). */
  total?: number;
  /** The key of the last row, to pass as `after`; absent when `orderBy` sorts the page, or nothing pages it. */
  endCursor?: string;
  /** Whether more records exist after endCursor. */
  hasMore?: boolean;
}

/** `ListResult<Post>` as a value, in a `fronds.ts` written by hand. */
export function ListResult(row: SchemaView): TypeNode {
  return { of: 'ListResult', args: [row] };
}
