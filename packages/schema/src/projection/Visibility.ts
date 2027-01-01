import { Boundary } from '../axis/boundary/Boundary.js';
import { RowBoundary } from '../axis/boundary/RowBoundary.js';
import { Role } from '../axis/role/Role.js';
import { Shapes } from '../axis/shape/Shape.js';
import { EmbeddedFields } from '../field/EmbeddedFields.js';
import type { Field } from '../field/Field.js';
import type { Fields } from '../field/Fields.js';

/**
 * What a caller may write and read of an entity.
 * Ex: `new Visibility(Post.getFields()).input`.
 */
export class Visibility {
  constructor(private readonly fields: Fields) {}

  get input(): Fields {
    return this.fieldsWhere(
      (field) =>
        new Boundary(field).in !== 'closed' &&
        !(new Role(field).primary && field.lifecycle?.create),
    );
  }

  get output(): Fields {
    return this.fieldsWhere((field) => new Boundary(field).out !== 'closed');
  }

  hides(): boolean {
    return Object.values(this.fields).some(
      (field) =>
        new Boundary(field).out === 'closed' ||
        new Visibility(EmbeddedFields.in(field.shape)?.entityFields ?? {}).hides(),
    );
  }

  private fieldsWhere(isKept: (field: Field) => boolean): Fields {
    return Object.fromEntries(
      Object.entries(this.fields).filter(([, field]) => isKept(field)),
    );
  }

  withBlanks(input: Record<string, unknown>): Record<string, unknown> {
    const blank = Object.entries(this.input).filter(
      ([key, field]) =>
        input[key] === undefined &&
        Shapes.isNullable(field.shape) &&
        field.lifecycle?.create === undefined,
    );

    return { ...input, ...Object.fromEntries(blank.map(([key]) => [key, null])) };
  }

  toSend(row: Record<string, unknown>): Record<string, unknown> {
    const { fields } = this;

    return Object.fromEntries(
      Object.entries(row)
        .filter(
          ([key]) =>
            !Object.hasOwn(fields, key) || new Boundary(fields[key]!).in !== 'closed',
        )
        .map(([key, value]) => [key, Visibility.toSendInside(fields[key], value)]),
    );
  }

  private static toSendInside(field: Field | undefined, value: unknown): unknown {
    const embedded = EmbeddedFields.in(field?.shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);

    return embedded.toValue(new Visibility(embedded.fieldsOf(row)).toSend(row));
  }

  decode(record: Record<string, unknown>): Record<string, unknown> {
    const row: Record<string, unknown> = { ...record };
    for (const [key, field] of Object.entries(this.fields)) {
      if (record[key] === null || record[key] === undefined) continue;
      const verdict = new Boundary(field).decode(record[key]);
      if ('value' in verdict) row[key] = verdict.value;
    }

    return row;
  }

  encode(record: Record<string, unknown>): Record<string, unknown> {
    return new RowBoundary(this.fields).encode(record);
  }
}
