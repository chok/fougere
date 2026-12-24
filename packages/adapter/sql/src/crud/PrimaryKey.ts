import { UnnamedRowError } from '@fougere/core/contract';
import { Role } from '@fougere/schema';
import type { FilterableQuery } from './Criteria.js';
import type { RowMapping } from './RowMapping.js';

/** A row's key: its value, or the value of each field when several make it. */
export type Id = string | Record<string, unknown>;

/** What names one row of a table. */
export class PrimaryKey {
  readonly fields: readonly string[];

  constructor(private readonly rows: RowMapping) {
    this.fields = Object.entries(rows.fields).filter(([, field]) => Role.of(field).isPrimary()).map(([name]) => name);
  }

  get isComposite(): boolean {
    return this.fields.length > 1;
  }

  /** The columns it is made of. */
  get columns(): string[] {
    return this.fields.map((field) => this.rows.column(field));
  }

  /** The key of a row being written, `undefined` while it has none. */
  idOf(data: Record<string, unknown>): Id | undefined {
    return this.isComposite
      ? Object.fromEntries(this.fields.map((field) => [field, data[field]]))
      : data[this.fields[0]!] as string | undefined;
  }

  /** A key as one text, to find a row again among others. */
  toText(id: Id): string {
    return this.isComposite ? JSON.stringify(this.fields.map((field) => this.valueIn(id, field))) : String(id);
  }

  textOfRow(data: Record<string, unknown>): string {
    return this.toText(this.idOf(data) ?? 'undefined');
  }

  /** Refuses to look for a row by a key the entity does not have: the statement would be about every row. */
  refuseUnnamed(): void {
    if (this.fields.length === 0) throw new UnnamedRowError(this.rows.table.name);
  }

  where<Query extends FilterableQuery<Query>>(query: Query, id: Id): Query {
    this.refuseUnnamed();

    return this.fields.reduce((narrowed, field) =>
      narrowed.where(this.rows.column(field), '=', this.rows.filterValue(field, this.valueIn(id, field))), query);
  }

  /** The rows holding one of these keys. */
  whereAny<Query extends FilterableQuery<Query>>(query: Query, ids: readonly Id[]): Query {
    this.refuseUnnamed();
    const [field] = this.fields;
    if (ids.length === 1) return this.where(query, ids[0]!);

    return query.where(this.rows.column(field!), 'in', ids.map((id) => this.rows.filterValue(field!, id)));
  }

  /** One field of a key; a simple key is its own value, a date included. */
  private valueIn(id: Id, field: string): unknown {
    return this.isComposite ? (id as Record<string, unknown>)[field] : id;
  }

  /** Refuses a gesture that takes one value per key. */
  refuseComposite(method: string, instead: string): void {
    if (this.isComposite) throw new Error(`${this.rows.table.name}.${method}: the primary key is composite (${this.fields.join(', ')}) — ${instead}.`);
  }
}
