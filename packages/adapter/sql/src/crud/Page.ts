import type { ListOptions, ListResult, Values } from '@fougere/core';
import { ListPage } from '@fougere/core/contract';
import { sql } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { PrimaryKey } from './PrimaryKey.js';
import type { RowMapping } from './RowMapping.js';

/** The part of a list a caller asked for, one row more being read to tell whether another follows. */
export class Page {
  /** The most rows an engine may be asked for, where it takes no offset without a limit. */
  private static readonly EVERY_ROW = 1_000_000_000;

  private readonly page: ListPage;

  constructor(
    private readonly rows: RowMapping,
    private readonly key: PrimaryKey,
    private readonly dialect: Dialect,
    private readonly options: ListOptions,
  ) {
    this.page = new ListPage(options, key.field);
  }

  /** The query, sorted and cut. */
  apply(query: any): any {
    const { after, orderBy, order, limit } = this.options;
    const key = this.key.column;
    if (after !== undefined) this.key.refuseUnnamed();
    let pageQuery = after ? query.where(key, '>', after) : query;
    if (this.page.isByKey()) pageQuery = pageQuery.orderBy(key, 'asc');
    if (orderBy)
      pageQuery = pageQuery.orderBy(
        this.rows.column(orderBy),
        order === 'desc' ? 'desc' : 'asc',
      );

    return Page.limit(
      pageQuery,
      this.dialect,
      limit === undefined ? undefined : limit + 1,
      this.page.skippedRows,
    );
  }

  /** The list answered, each row shown by `show`. */
  answer(rows: readonly Values[], show: (row: Values) => Values): ListResult<Values> {
    return this.page.answer(rows, show);
  }

  /** `count` rows of a query past the first `offset`, the way the engine says it. */
  static limit(
    query: any,
    { paging }: Dialect,
    count: number | undefined,
    offset = 0,
  ): any {
    if (count === undefined && offset === 0) return query;
    if (paging === 'limit') {
      const limited = query.limit(count ?? Page.EVERY_ROW);

      return offset === 0 ? limited : limited.offset(offset);
    }
    const sorted =
      query.toOperationNode().orderBy === undefined
        ? query.orderBy(sql`(select null)`)
        : query;
    const skippedRows = sorted.offset(offset);

    return count === undefined ? skippedRows : skippedRows.fetch(count);
  }
}
