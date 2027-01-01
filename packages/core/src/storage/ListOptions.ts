import type { Shape, TypeNode } from '@fougere/schema';
import type { SelectOption } from './SelectOption.js';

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

/** The scalar shape of each list option, absent for criteria and schema views. */
export const LIST_OPTION_SHAPES: Readonly<Record<string, Shape | undefined>> = {
  limit: { type: 'integer' },
  offset: { type: 'integer' },
  page: { type: 'integer' },
  after: { type: 'string' },
  orderBy: { type: 'string' },
  order: { type: 'string', enum: ['asc', 'desc'] },
  count: { type: 'boolean' },
  where: undefined,
  select: undefined,
} satisfies Record<keyof (ListOptions & SelectOption), Shape | undefined>;

/** The keys `list()` answers to, checked against `ListOptions` so neither can drift. */
export const LIST_OPTION_KEYS = Object.keys(LIST_OPTION_SHAPES);
