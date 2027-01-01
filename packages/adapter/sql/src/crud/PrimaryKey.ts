import { UnnamedRowError } from '@fougere/core/contract';
import { FieldSet } from '@fougere/schema';
import type { FilterableQuery } from './Criteria.js';
import type { RowMapping } from './RowMapping.js';

/** What names one row of a table. */
export class PrimaryKey {
  readonly field: string | undefined;

  constructor(private readonly rows: RowMapping) {
    this.field = new FieldSet(rows.fields).primary;
  }

  get column(): string | undefined {
    return this.field === undefined ? undefined : this.rows.column(this.field);
  }

  /** The key of a row being written, `undefined` while it has none. */
  idOf(data: Record<string, unknown>): string | undefined {
    return this.field === undefined
      ? undefined
      : (data[this.field] as string | undefined);
  }

  /** The key of a row as one text, to find it again among others. */
  textOfRow(data: Record<string, unknown>): string {
    return String(this.idOf(data));
  }

  /** Refuses to look for a row by a key the entity does not have: the statement would be about every row. */
  refuseUnnamed(): string {
    if (this.field === undefined) throw new UnnamedRowError(this.rows.table.name);

    return this.field;
  }

  where<Query extends FilterableQuery<Query>>(query: Query, id: string): Query {
    const field = this.refuseUnnamed();

    return query.where(this.rows.column(field), '=', this.rows.filterValue(field, id));
  }

  /** The rows holding one of these keys. */
  whereAny<Query extends FilterableQuery<Query>>(
    query: Query,
    ids: readonly string[],
  ): Query {
    const field = this.refuseUnnamed();
    if (ids.length === 1) return this.where(query, ids[0]!);

    return query.where(
      this.rows.column(field),
      'in',
      ids.map((id) => this.rows.filterValue(field, id)),
    );
  }
}
