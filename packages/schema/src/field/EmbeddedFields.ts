import { Shapes, type Shape } from '../axis/shape/Shape.js';
import { isObject } from '../lib/utils.js';
import type { Field } from './Field.js';
import type { Fields } from './Fields.js';
import type { EmbeddedProperty } from './EmbeddedShape.js';
import { InputRefusal } from '../lib/InputRefusal.js';
import type { ValidationError } from '../lib/ValidationError.js';

type Row = Record<string, unknown>;

/**
 * An object or a list inside a field, read as an entity with no name.
 * Ex: `EmbeddedFields.in(json(Address).shape)` has the fields of `Address`.
 */
export class EmbeddedFields {
  private static readonly known = new WeakMap<object, EmbeddedFields>();

  readonly fields: Fields;

  readonly isClosed: boolean;

  readonly isList: boolean;

  private readonly others: Field | undefined;

  private constructor({
    type,
    properties = {},
    required,
    additionalProperties,
    propertyNames,
    prefixItems = [],
    items,
  }: Partial<Shape>) {
    this.isList = type === 'array';
    this.fields = Object.fromEntries(
      Object.entries(this.isList ? prefixItems : properties).map(([key, property]) => [
        key,
        EmbeddedFields.fieldOf(property, required?.includes(key) ?? false),
      ]),
    );
    this.others = EmbeddedFields.toRead(this.isList ? items : additionalProperties);
    this.isClosed =
      !this.isList &&
      (additionalProperties === false ||
        (propertyNames?.enum?.every((name) => Object.hasOwn(properties, String(name))) ??
          false));
  }

  static in(shape: Shape | undefined): EmbeddedFields | undefined {
    const base = Shapes.withoutNull(shape);
    if (base?.type !== 'object' && base?.type !== 'array') return undefined;
    const embedded = this.known.get(base) ?? new EmbeddedFields(base);
    this.known.set(base, embedded);

    return embedded.others || Object.keys(embedded.fields).length > 0 || base.properties
      ? embedded
      : undefined;
  }

  holds(value: unknown): value is Row | unknown[] {
    return this.isList ? Array.isArray(value) : isObject(value);
  }

  toRow(value: Row | unknown[]): Row {
    return Array.isArray(value) ? Object.fromEntries(value.entries()) : value;
  }

  toValue(row: Row): unknown {
    return this.isList ? Object.values(row) : row;
  }

  fieldsOf(row: Row): Fields {
    const { others } = this;
    if (!others) return this.fields;

    return {
      ...this.fields,
      ...Object.fromEntries(
        Object.keys(row)
          .filter((key) => !Object.hasOwn(this.fields, key))
          .map((key) => [key, others]),
      ),
    };
  }

  givenTwice(row: Row): ValidationError | undefined {
    const key = this.isList ? this.keyOfItems : undefined;
    if (key === undefined) return undefined;

    const seen = new Set<unknown>();
    for (const [position, item] of Object.entries(row)) {
      const value = isObject(item) ? EmbeddedFields.keyText(item[key]) : undefined;
      if (value !== undefined && seen.has(value))
        return { path: [position, key], message: InputRefusal.givenTwice };
      seen.add(value);
    }

    return undefined;
  }

  static keyText(key: unknown): string | undefined {
    return JSON.stringify(key);
  }

  get entityFields(): Fields {
    return this.isList
      ? (EmbeddedFields.in(this.others?.shape)?.fields ?? {})
      : this.fields;
  }

  get keyOfItems(): string | undefined {
    return Object.entries(this.entityFields).find(
      ([, field]) => field.role?.primary,
    )?.[0];
  }

  private static toRead(shape: unknown): Field | undefined {
    const isRead =
      isObject(shape) &&
      ['date', 'object', 'array'].includes(
        Shapes.typeOf(shape as unknown as Shape) ?? '',
      );

    return isRead ||
      (isObject(shape) &&
        ['readOnly', 'writeOnly', 'format'].some(
          (keyword) => shape[keyword] !== undefined,
        ))
      ? EmbeddedFields.fieldOf(shape, false)
      : undefined;
  }

  private static fieldOf(property: unknown, isRequired: boolean): Field {
    const {
      readOnly,
      writeOnly,
      'x-fougere': axes,
      ...shape
    } = (isObject(property) ? property : {}) as Partial<EmbeddedProperty>;
    const codec = typeof axes?.boundary === 'object' ? axes.boundary : {};

    return {
      shape,
      boundary:
        readOnly || writeOnly
          ? {
              ...codec,
              ...(readOnly && { in: 'closed' }),
              ...(writeOnly && { out: 'closed' }),
            }
          : axes?.boundary,
      role: axes?.role,
      lifecycle: axes?.lifecycle ?? (isRequired ? undefined : { create: 'optional' }),
    } as Field;
  }
}
