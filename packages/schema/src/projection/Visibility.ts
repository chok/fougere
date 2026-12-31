import { Boundary } from '../axis/boundary/Boundary.js';
import { RowBoundary } from '../axis/boundary/RowBoundary.js';
import { Role } from '../axis/role/Role.js';
import { Shapes } from '../axis/shape/Shape.js';
import { EmbeddedFields } from '../field/EmbeddedFields.js';
import type { Field } from '../field/Field.js';
import type { Fields } from '../field/Fields.js';

/**
 * What a caller may write and read of an entity.
 * Ex: `Visibility.of(Post.getFields()).input`.
 */
export class Visibility {
  private constructor(private readonly fields: Fields) {}

  static of(fields: Fields): Visibility {
    return new Visibility(fields);
  }

  get input(): Fields {
    return this.fieldsWhere((field) => Boundary.of(field).in !== 'closed' && !(Role.of(field).primary && field.lifecycle?.create));
  }

  get output(): Fields {
    return this.fieldsWhere((field) => Boundary.of(field).out !== 'closed');
  }

  private fieldsWhere(isKept: (field: Field) => boolean): Fields {
    return Object.fromEntries(Object.entries(this.fields).filter(([, field]) => isKept(field)));
  }

  withBlanks(input: Record<string, unknown>): Record<string, unknown> {
    const blank = Object.entries(this.input)
      .filter(([key, field]) => input[key] === undefined && Shapes.isNullable(field.shape) && field.lifecycle?.create === undefined);

    return { ...input, ...Object.fromEntries(blank.map(([key]) => [key, null])) };
  }

  /** A row that was read, as a caller may send it back: without what the server writes, at any depth. */
  toSend(row: Record<string, unknown>, isInside = false): Record<string, unknown> {
    const { fields } = this;

    return Object.fromEntries(Object.entries(row)
      .filter(([key]) => !Object.hasOwn(fields, key) || Visibility.isSentBack(fields[key]!, isInside))
      .map(([key, value]) => [key, Visibility.toSendInside(fields[key], value)]));
  }

  /** Inside, an entity that was there is changed, so what is written once stays out, its key apart. */
  private static isSentBack(field: Field, isInside: boolean): boolean {
    if (Boundary.of(field).in === 'closed') return false;

    return !isInside || Role.of(field).primary || field.lifecycle?.update !== 'forbidden';
  }

  private static toSendInside(field: Field | undefined, value: unknown): unknown {
    const embedded = EmbeddedFields.of(field?.shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);

    return embedded.toValue(Visibility.of(embedded.fieldsOf(row)).toSend(row, true));
  }

  /** What another process sent; a value it cannot convert stays as it is. */
  decode(record: Record<string, unknown>): Record<string, unknown> {
    const row: Record<string, unknown> = { ...record };
    for (const [key, field] of Object.entries(this.fields)) {
      if (record[key] === null || record[key] === undefined) continue;
      const verdict = Boundary.of(field).decode(record[key]);
      if ('value' in verdict) row[key] = verdict.value;
    }

    return row;
  }

  encode(record: Record<string, unknown>): Record<string, unknown> {
    return new RowBoundary(this.fields).encode(record);
  }
}
