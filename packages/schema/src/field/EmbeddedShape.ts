import { Boundary } from '../axis/boundary/Boundary.js';
import type { Shape } from '../axis/shape/Shape.js';
import { InputValidator } from '../validator/InputValidator.js';
import type { Field, FieldDeclaration } from './Field.js';
import type { Fields } from './Fields.js';

export type EmbeddedProperty = Shape & { readOnly?: boolean; writeOnly?: boolean; 'x-fougere'?: Pick<FieldDeclaration, 'role' | 'boundary' | 'lifecycle'> };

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
    const { lifecycle, role } = field;
    const isFilled = lifecycle?.update === 'now' || (lifecycle?.create !== undefined && lifecycle.create !== 'optional');

    return {
      ...field.shape,
      ...(incoming === 'closed' && { readOnly: true }),
      ...(outgoing === 'closed' && { writeOnly: true }),
      ...((role?.primary || hasCodec || isFilled) && {
        'x-fougere': { ...(role?.primary && { role: { primary: true } }), ...(hasCodec && { boundary: field.boundary }), ...(isFilled && { lifecycle }) },
      }),
    };
  }
}
