import type { TypeNode } from '@fougere/schema';

/** Options for list queries — pagination, sorting, counting. */
export interface ListOptions {
  /** Number of records to return, by key unless `orderBy` says otherwise. */
  limit?: number;

  /** Offset-based: skip N records. */
  offset?: number;

  /** Page-based: 1-indexed page number (requires limit). */
  page?: number;

  /** Cursor-based: fetch records after this ID. */
  after?: string;

  /** Field name to order by. */
  orderBy?: string;

  /** Sort direction (default: 'asc'). */
  order?: 'asc' | 'desc';

  /** If true, also returns total count (for pagination UIs). */
  count?: boolean;

  /**
   * Equality criteria, field by field.
   * Ex: `{ orderId: '…' }`.
   */
  where?: Record<string, unknown>;
}

/** `ListOptions` as a value, in a `fronds.ts` written by hand. */
export const ListOptions: TypeNode = { of: 'ListOptions', args: [] };

/** Whether a list comes out by key, which is what makes the key of its last row a cursor. */
export function pagesByKey({ orderBy, limit, offset, page, after }: ListOptions = {}): boolean {
  return orderBy === undefined && [limit, offset, page, after].some((asked) => asked !== undefined);
}
