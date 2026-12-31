import { Boundary, type BoundaryRef } from '../axis/boundary/Boundary.js';
import type { Shape } from '../axis/shape/Shape.js';
import { InputValidator } from '../validator/InputValidator.js';
import type { Field } from './Field.js';
import type { Fields } from './Fields.js';

export type EmbeddedProperty = Shape & { readOnly?: boolean; writeOnly?: boolean; 'x-fougere'?: { boundary?: BoundaryRef } };

/** The fields of an entity written as one shape, which `EmbeddedFields` reads back. */
export class EmbeddedShape {
  static of(fields: Fields): Shape {
    const validator = InputValidator.of(fields);
    const names = Object.keys(fields);
    const required = names.filter((name) => validator.requires(fields[name]!));

    return {
      type: 'object',
      properties: Object.fromEntries(names.map((name) => [name, EmbeddedShape.propertyOf(fields[name]!)])),
      ...(required.length > 0 && { required }),
      propertyNames: { type: 'string', enum: names },
    };
  }

  private static propertyOf(field: Field): EmbeddedProperty {
    const { in: incoming, out: outgoing } = Boundary.rulesOf(field);
    const hasCodec = typeof incoming === 'object' || typeof outgoing === 'object';

    return {
      ...field.shape,
      ...(incoming === 'closed' && { readOnly: true }),
      ...(outgoing === 'closed' && { writeOnly: true }),
      ...(hasCodec && { 'x-fougere': { boundary: field.boundary } }),
    };
  }
}
