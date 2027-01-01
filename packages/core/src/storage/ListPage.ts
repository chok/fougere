import type { ListOptions } from './ListOptions.js';
import type { ListResult } from './ListResult.js';
import type { Values } from './Values.js';

/** The part of a list a caller asked for, and what it says of the rows that follow. */
export class ListPage {
  constructor(
    private readonly options: ListOptions,
    private readonly primary: string | undefined,
  ) {}

  /** Whether the rows come out by key, which is what makes the key of the last one a cursor. */
  isByKey(): boolean {
    const { orderBy, limit, offset, page, after } = this.options;
    const isCut = [limit, offset, page, after].some((option) => option !== undefined);

    return this.primary !== undefined && orderBy === undefined && isCut;
  }

  /** Ex: 20 for the third page of 10. */
  get skippedRows(): number {
    const { limit, offset = 0, page } = this.options;

    return Math.max(
      page !== undefined && limit !== undefined ? (page - 1) * limit : offset,
      0,
    );
  }

  /** The list answered, from the rows past those skipped: one more than `limit` says that others follow. */
  answer(rows: readonly Values[], show: (row: Values) => Values): ListResult<Values> {
    const { limit = rows.length } = this.options;
    const pageRows = rows.slice(0, limit);
    const last = pageRows.at(-1);
    const list: ListResult<Values> = pageRows.map(show);
    list.hasMore = rows.length > limit;
    if (last && this.isByKey()) list.endCursor = String(last[this.primary!] ?? '');

    return list;
  }
}
