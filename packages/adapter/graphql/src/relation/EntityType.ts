import { FieldSet, type Fields } from '@fougere/schema';
import { RowsByKey } from './RowsByKey.js';

/** An entity served over GraphQL: its type, and where its rows are read. */
export class EntityType {
  /** The facade that lists its rows — absent when no address does. */
  facade?: Record<string, Function>;

  private readonly rowsByField = new Map<string, RowsByKey>();

  constructor(
    readonly type: any,
    /** Its own fields, from which its relations are read, not those of a view of it. */
    readonly fields: Fields,
    readonly frond: string,
    readonly presentedFields: ReadonlySet<string>,
  ) {}

  get primary(): string {
    return new FieldSet(this.fields).primary ?? 'id';
  }

  lists(): boolean {
    return typeof this.facade?.list === 'function';
  }

  /** Its rows by one of its fields, read together whichever relation asks. */
  rowsBy(field: string): RowsByKey {
    const rows = this.rowsByField.get(field) ?? new RowsByKey(this.facade!, field);
    this.rowsByField.set(field, rows);

    return rows;
  }
}
