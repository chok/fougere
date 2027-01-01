import type { SchemaView, TypeNode } from '@fougere/schema';

/** What a paged operation answers: the rows, and what the storage said about the rest. */
export interface Page<Row> {
  items: Row[];
  /** Only when the caller asked to count. */
  total?: number;
  hasMore?: boolean;
  endCursor?: string;
}

/** `Page(Post)` is `Page<Post>` as a value, in a `fronds.ts` written by hand. */
export const Page = Object.assign(
  (row: SchemaView): TypeNode => ({ of: 'Page', args: [row] }),
  {
    /** The page an operation hands over, from a storage's list or a page already. */
    from<Row>(rows: Page<Row> | readonly Row[]): Page<Row> {
      if (!Array.isArray(rows)) return rows as Page<Row>;

      const { total, hasMore, endCursor } = rows as unknown as Omit<Page<Row>, 'items'>;

      return {
        items: [...rows],
        ...(total !== undefined && { total }),
        ...(hasMore !== undefined && { hasMore }),
        ...(endCursor !== undefined && { endCursor }),
      };
    },
  },
);
