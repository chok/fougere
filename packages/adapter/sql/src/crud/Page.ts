import type { ListOptions, ListResult } from '@fougere/core';
import { pagesByKey } from '@fougere/core/contract';
import { sql } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { PrimaryKey } from './PrimaryKey.js';
import type { RowMapping } from './RowMapping.js';

/** The part of a list a caller asked for, one row more being read to tell whether another follows. */
export class Page {
  /** The most rows an engine may be asked for, where it takes no offset without a limit. */
  private static readonly EVERY_ROW = 1_000_000_000;

  constructor(
    private readonly rows: RowMapping,
    private readonly key: PrimaryKey,
    private readonly dialect: Dialect,
    private readonly options: ListOptions = {},
  ) {}

  /** The query, sorted and cut. */
  apply(query: any): any {
    const { after, orderBy, order, limit, page, offset = 0 } = this.options;
    const [key] = this.key.columns;
    if (after !== undefined) this.key.refuseUnnamed();
    let pageQuery = after ? query.where(key, '>', after) : query;
    if (this.isByKey()) pageQuery = pageQuery.orderBy(key, 'asc');
    if (orderBy) pageQuery = pageQuery.orderBy(this.rows.column(orderBy), order === 'desc' ? 'desc' : 'asc');
    const skippedRows = page !== undefined && limit !== undefined ? (page - 1) * limit : offset;

    return Page.limit(pageQuery, this.dialect, limit === undefined ? undefined : limit + 1, skippedRows);
  }

  /** The rows read, as a list saying what comes next. */
  toList(read: Record<string, unknown>[]): ListResult<Record<string, unknown>> {
    const { limit } = this.options;
    const hasMore = limit !== undefined && read.length > limit;
    const list: ListResult<Record<string, unknown>> = hasMore ? read.slice(0, limit) : read;
    const last = list.at(-1);
    list.hasMore = hasMore;
    if (last && this.isByKey()) list.endCursor = String(last[this.key.fields[0]!] ?? '');

    return list;
  }

  private isByKey(): boolean {
    return this.key.fields.length > 0 && pagesByKey(this.options);
  }

  /** `count` rows of a query past the first `offset`, the way the engine says it. */
  static limit(query: any, { paging }: Dialect, count: number | undefined, offset = 0): any {
    if (count === undefined && offset === 0) return query;
    if (paging === 'limit') {
      const limited = query.limit(count ?? Page.EVERY_ROW);

      return offset === 0 ? limited : limited.offset(offset);
    }
    const sorted = query.toOperationNode().orderBy === undefined ? query.orderBy(sql`(select null)`) : query;
    const skippedRows = sorted.offset(offset);

    return count === undefined ? skippedRows : skippedRows.fetch(count);
  }
}
