import type { BoundaryRef } from '../axis/boundary/Boundary.js';
import { Shapes, type Shape } from '../axis/shape/Shape.js';
import type { Field } from './Field.js';
import type { Fields } from './Fields.js';

type Property = Shape & { readOnly?: boolean; writeOnly?: boolean; 'x-fougere'?: { boundary?: BoundaryRef } };

/**
 * The fields of an object held by a field, read as those of an entity with no name.
 * Ex: `EmbeddedFields.of(json(Address).shape)` has `street` and `zip`.
 */
export class EmbeddedFields {
  private static readonly known = new WeakMap<object, EmbeddedFields>();
  private static readonly lists = new WeakMap<object, Shape>();

  readonly fields: Fields;

  /** Whether it refuses a key it does not name. */
  readonly isClosed: boolean;

  private constructor({ properties, required, additionalProperties, propertyNames }: Partial<Shape>) {
    this.isClosed = additionalProperties === false || propertyNames !== undefined;
    this.fields = Object.fromEntries(Object.entries(properties as Record<string, Property>)
      .map(([key, property]) => [key, EmbeddedFields.fieldOf(property, required?.includes(key) ?? false)]));
  }

  static of(shape: Shape | undefined): EmbeddedFields | undefined {
    const base = Shapes.of(shape).base as Shape | undefined;
    if (base?.type !== 'object' || !base.properties) return undefined;
    const embedded = this.known.get(base) ?? new EmbeddedFields(base);
    this.known.set(base, embedded);

    return embedded;
  }

  /** What a list holds, as a field; none for plain values, which need no field. */
  static itemOf(shape: Shape | undefined): Field | undefined {
    const base = Shapes.of(shape).base;
    const items = base?.type === 'array' ? base.items as Shape | undefined : undefined;

    return ['date', 'object', 'array'].includes(Shapes.typeOf(items) ?? '') ? { shape: items } as Field : undefined;
  }

  /** The shape of a list, whatever it holds. */
  static listAlone(shape: Shape): Shape {
    const { items: _items, ...list } = shape;
    const alone = this.lists.get(shape) ?? list as Shape;
    this.lists.set(shape, alone);

    return alone;
  }

  private static fieldOf({ readOnly, writeOnly, 'x-fougere': axes, ...shape }: Property, isRequired: boolean): Field {
    const codec = typeof axes?.boundary === 'object' ? axes.boundary : {};

    return {
      shape,
      boundary: readOnly || writeOnly ? { ...codec, ...(readOnly && { in: 'closed' }), ...(writeOnly && { out: 'closed' }) } : axes?.boundary,
      ...(!isRequired && { lifecycle: { create: 'optional' } }),
    } as Field;
  }
}
