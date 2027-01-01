import { Boundary } from '../axis/boundary/Boundary.js';
import type { Shape } from '../axis/shape/Shape.js';
import { InputValidator } from '../validator/InputValidator.js';
import type { Field, FieldDeclaration } from './Field.js';
import type { SchemaView } from '../SchemaView.js';

export type EmbeddedProperty = Shape & {
  readOnly?: boolean;
  writeOnly?: boolean;
  'x-fougere'?: Pick<FieldDeclaration, 'role' | 'boundary' | 'lifecycle'>;
};

/** The fields of an entity written as one shape, which `EmbeddedFields` reads back. */
export class EmbeddedShape {
  private static readonly entities = new WeakMap<object, SchemaView>();

  /**
   * The entities kept in the fields of another, each with where it stands.
   * Ex: `{ path: ['lines'], entity: Line }` for `lines: list(json(Line))`.
   */
  static entitiesIn(
    schema: SchemaView,
  ): { path: readonly string[]; entity: SchemaView }[] {
    return Object.entries(schema.getFields()).flatMap(([name, { shape }]) => {
      const entity = EmbeddedShape.entityOf(shape);
      if (!entity) return [];

      return [
        { path: [name], entity },
        ...EmbeddedShape.entitiesIn(entity).map((inner) => ({
          ...inner,
          path: [name, ...inner.path],
        })),
      ];
    });
  }

  private static entityOf(shape: Shape | undefined): SchemaView | undefined {
    return (
      shape &&
      (shape.properties
        ? EmbeddedShape.entities.get(shape.properties)
        : EmbeddedShape.entityOf(shape.items))
    );
  }

  static fromSchema(schema: SchemaView): Shape {
    const fields = schema.getFields();
    const validator = new InputValidator(fields, { byServer: true });
    const names = Object.keys(fields);
    const required = names.filter((name) => validator.requires(fields[name]!));

    const properties = Object.fromEntries(
      names.map((name) => [name, EmbeddedShape.propertyOf(fields[name]!)]),
    );
    EmbeddedShape.entities.set(properties, schema);

    return {
      type: 'object',
      properties,
      ...(required.length > 0 && { required }),
      propertyNames: { type: 'string', enum: names },
    };
  }

  private static propertyOf(field: Field): EmbeddedProperty {
    const { in: incoming, out: outgoing } = Boundary.rulesOf(field);
    const hasCodec = typeof incoming === 'object' || typeof outgoing === 'object';
    const { lifecycle, role } = field;
    const hasLifecycle =
      lifecycle?.update !== undefined ||
      (lifecycle?.create !== undefined && lifecycle.create !== 'optional');

    return {
      ...field.shape,
      ...(incoming === 'closed' && { readOnly: true }),
      ...(outgoing === 'closed' && { writeOnly: true }),
      ...((role?.primary || hasCodec || hasLifecycle) && {
        'x-fougere': {
          ...(role?.primary && { role: { primary: true } }),
          ...(hasCodec && { boundary: field.boundary }),
          ...(hasLifecycle && { lifecycle }),
        },
      }),
    };
  }
}
