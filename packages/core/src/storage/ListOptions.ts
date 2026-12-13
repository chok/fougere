import type { TypeNode } from '@fougere/schema';

/** Options for list queries — pagination, sorting, counting. */
export interface ListOptions {
  /** Number of records to return. */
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
