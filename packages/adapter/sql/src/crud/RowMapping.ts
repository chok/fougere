import type { Values } from '@fougere/core';
import {
  FieldSet,
  Lifecycle,
  Role,
  RowLifecycle,
  UUID_GENERATORS,
  type Field,
  type Fields,
  type SchemaView,
} from '@fougere/schema';
import type { Dialect } from '../dialect/Dialect.js';
import type { Table } from '../table/Table.js';
import { ValueCodec } from '../ValueCodec.js';

/** An entity's rows on both sides: under the names of its fields, and under those of its columns. */
export class RowMapping {
  private static readonly UUID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  /** A UUID no row holds, asked for in place of a text the engine would refuse to compare. */
  private static readonly UNUSED_UUID = '00000000-0000-0000-0000-000000000000';

  readonly fields: Fields;

  readonly lifecycle: RowLifecycle;

  private readonly columnOf: ReadonlyMap<string, string>;

  private readonly fieldOf: ReadonlyMap<string, string>;

  private readonly codecs: ReadonlyMap<string, ValueCodec>;

  /** The fields the engine keeps as UUIDs. */
  private readonly uuids: ReadonlySet<string>;

  constructor(
    readonly table: Table,
    entity: SchemaView,
    dialect: Dialect,
  ) {
    const { columns } = table;

    this.fields = entity.getFields();
    this.lifecycle = new RowLifecycle(this.fields);
    this.columnOf = new Map(columns.map((column) => [column.field, column.name]));
    this.fieldOf = new Map(columns.map((column) => [column.name, column.field]));
    this.codecs = ValueCodec.byField(columns);
    this.uuids = new Set(
      columns
        .filter((column) => {
          const uuid = column.uuid || this.referencesUuids(this.fields[column.field]);

          return (
            dialect.columnType({ ...column, uuid }, table.isKeyed(column)) === 'uuid'
          );
        })
        .map((column) => column.field),
    );
  }

  column(field: string): string {
    return this.columnOf.get(field) ?? field;
  }

  toRow(data: Values): Values {
    const row: Values = {};
    for (const [field, value] of Object.entries(data))
      row[this.column(field)] = this.encode(field, value);

    return row;
  }

  /** What the entity declares of a row; a column another view of the table holds is left out. */
  fromRow(row: Values): Values {
    const data: Values = {};
    for (const [column, value] of Object.entries(row)) {
      const field = this.fieldOf.get(column);
      if (field !== undefined) data[field] = this.codecs.get(field)?.read(value) ?? value;
    }

    return data;
  }

  /** A value as a filter compares it. */
  filterValue(field: string, value: unknown): unknown {
    if (
      this.uuids.has(field) &&
      !(typeof value === 'string' && RowMapping.UUID.test(value))
    )
      return RowMapping.UNUSED_UUID;

    return this.encode(field, value);
  }

  private encode(field: string, value: unknown): unknown {
    return this.codecs.get(field)?.write(value) ?? value;
  }

  private referencesUuids(field: Field | undefined): boolean {
    if (!field || new Role(field).relation?.kind !== 'one') return false;
    const target = new Role(field).relation?.to();
    const fields = target?.getFields?.() ?? {};
    const key = fields[new FieldSet(fields).primary ?? ''];
    const generator = key && new Lifecycle(key).create?.generate;

    return generator !== undefined && UUID_GENERATORS.has(generator);
  }
}
