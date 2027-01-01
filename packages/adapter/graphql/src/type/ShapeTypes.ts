import { Boundary, Shapes, upperFirst, type Shape, type Field } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';

const SCALARS: Record<string, string> = {
  integer: 'Int',
  number: 'Float',
  boolean: 'Boolean',
};
const TEXT = 'String';
const GRAPHQL_NAME = /^[_A-Za-z][_0-9A-Za-z]*$/;

/** The GraphQL type of a shape, as a caller sends it or as it reads it. */
export class ShapeTypes {
  constructor(
    private readonly draft: SchemaDraft,
    private readonly side: 'input' | 'output',
  ) {}

  /** The type of a field: its choices when GraphQL can spell them, named after `enumOwner`, else the type of its shape. */
  ofField(shape: Shape, fieldName: string, enumOwner: string, owner?: string): any {
    const values = ShapeTypes.choicesOf(shape);

    return (
      (values && this.draft.enumType(enumOwner, fieldName, values)) ??
      this.typeFor(shape, owner && `${owner}${upperFirst(fieldName)}`)
    );
  }

  /** `name` is what an object it holds is called; without one, that object is a text. */
  typeFor(shape: Shape | undefined, name?: string): any {
    const base = Shapes.withoutNull(shape);

    return base?.type === 'array'
      ? [this.single(base.items, name && `${name}Item`)]
      : this.single(base, name);
  }

  /** The value as its type says it: a date in ISO, and what has no type of its own as JSON. */
  static write(shape: Shape, type: any, value: unknown): unknown {
    if (value === null || value === undefined) return null;
    const written = new Boundary({ shape } as Field).encode(value);
    if (type === TEXT) return ShapeTypes.textOf(written);

    return Array.isArray(type) && type[0] === TEXT && Array.isArray(written)
      ? written.map(ShapeTypes.textOf)
      : written;
  }

  static textOf(value: unknown): unknown {
    return typeof value === 'object' && value !== null ? JSON.stringify(value) : value;
  }

  private single(shape: Shape | undefined, name: string | undefined): any {
    const base = Shapes.withoutNull(shape);
    if (base && name && Object.keys(ShapeTypes.propertiesOf(base)).length > 0)
      return this.nested(base, name);

    return SCALARS[String(base?.type)] ?? TEXT;
  }

  private nested(shape: Shape, name: string): any {
    if (this.side === 'input')
      return this.draft.shared(`input ${name}`, () =>
        this.draft.inputType(name, (t) => this.inputFields(t, shape, name)),
      );

    return this.draft.nestedType(name, (t) => this.outputFields(t, shape, name));
  }

  private inputFields(t: any, shape: Shape, name: string): Record<string, any> {
    const required = ShapeTypes.requiredIn(shape);

    return Object.fromEntries(
      Object.entries(ShapeTypes.propertiesOf(shape)).map(([key, property]) => [
        key,
        t.field({
          type: this.typeFor(property, `${name}${upperFirst(key)}`),
          required: required.has(key),
        }),
      ]),
    );
  }

  private outputFields(t: any, shape: Shape, name: string): Record<string, any> {
    const required = ShapeTypes.requiredIn(shape);
    const properties = Object.entries(ShapeTypes.propertiesOf(shape)).filter(
      ([, property]) => !property.writeOnly,
    );

    return Object.fromEntries(
      properties.map(([key, property]) => {
        const type = this.typeFor(property, `${name}${upperFirst(key)}`);
        const nullable = Shapes.isNullable(property) || !required.has(key);

        return [
          key,
          t.field({
            type,
            nullable,
            resolve: (parent: any) => ShapeTypes.write(property, type, parent[key]),
          }),
        ];
      }),
    );
  }

  private static propertiesOf(
    shape: Shape,
  ): Record<string, Shape & { writeOnly?: boolean }> {
    return shape.type === 'object' && 'properties' in shape
      ? ((shape.properties ?? {}) as Record<string, Shape>)
      : {};
  }

  private static requiredIn(shape: Shape): Set<string> {
    return new Set('required' in shape ? (shape.required ?? []) : []);
  }

  private static choicesOf(shape: Shape): string[] | undefined {
    const base = Shapes.withoutNull(shape);
    const values: readonly unknown[] = (base && 'enum' in base && base.enum) || [];
    const canBeSpelled =
      values.length > 0 &&
      values.every((value) => typeof value === 'string' && GRAPHQL_NAME.test(value));

    return canBeSpelled ? (values as string[]) : undefined;
  }
}
