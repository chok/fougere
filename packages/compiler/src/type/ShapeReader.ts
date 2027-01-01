import ts from '@typescript/typescript6';
import {
  Field,
  json,
  Schema,
  Shapes,
  type Entity,
  type SchemaView,
  type Shape,
} from '@fougere/schema';
import type { TypeArguments } from './TypeArguments.js';
import { Choice } from './Choice.js';
import { isSchema } from './isSchema.js';
import type { TypeReader } from './TypeReader.js';

/** An object type, written in place or under a name. */
export type ObjectType = ts.TypeLiteralNode | ts.InterfaceDeclaration;

interface Properties {
  shapes: Record<string, Shape>;
  required: string[];
}

/** An object type written in place, as a schema: nothing else of it is left once compiled. */
export class ShapeReader {
  constructor(
    private readonly reader: TypeReader,
    private readonly enclosing: readonly ObjectType[] = [],
  ) {}

  /**
   * Nothing when one of its properties is no data, a function for one.
   * Ex: `{ email: string; age?: number }` → `email` required, `age` a number.
   */
  async schema(
    node: ObjectType,
    typeArguments: TypeArguments,
  ): Promise<SchemaView | undefined> {
    const properties = await this.properties(node, typeArguments);

    return (
      properties &&
      Schema.fromFields({
        fields: Object.fromEntries(
          Object.entries(properties.shapes).map(([name, shape]) => [
            name,
            new Field(
              {
                shape,
                ...(properties.required.includes(name)
                  ? {}
                  : { lifecycle: { create: 'optional' } }),
              },
              name,
            ),
          ]),
        ),
      })
    );
  }

  private async object(
    node: ObjectType,
    typeArguments: TypeArguments,
  ): Promise<Shape | undefined> {
    const properties = await this.properties(node, typeArguments);

    return (
      properties && {
        type: 'object',
        properties: properties.shapes,
        ...(properties.required.length > 0 ? { required: properties.required } : {}),
        additionalProperties: false,
      }
    );
  }

  /** Nothing for a type that holds itself, which no finite schema writes. */
  private async properties(
    node: ObjectType,
    typeArguments: TypeArguments,
  ): Promise<Properties | undefined> {
    if (this.enclosing.includes(node)) return undefined;
    const nested = new ShapeReader(this.reader, [...this.enclosing, node]);
    const inherited = ts.isInterfaceDeclaration(node)
      ? await nested.inheritedProperties(node, typeArguments)
      : { shapes: {}, required: [] };
    if (!inherited) return undefined;
    const { shapes } = inherited;
    const required = inherited.required.filter(
      (name) => !node.members.some((member) => member.name?.getText() === name),
    );
    for (const member of node.members) {
      if (
        !ts.isPropertySignature(member) ||
        !member.type ||
        !(ts.isIdentifier(member.name) || ts.isStringLiteral(member.name))
      )
        return undefined;
      const shape = await nested.shape(member.type, typeArguments);
      if (!shape) return undefined;

      shapes[member.name.text] = shape;
      if (!member.questionToken) required.push(member.name.text);
    }

    return { shapes, required };
  }

  /** What an interface takes from those it extends. */
  private async inheritedProperties(
    node: ts.InterfaceDeclaration,
    typeArguments: TypeArguments,
  ): Promise<Properties | undefined> {
    const bases = await Promise.all(
      (node.heritageClauses ?? [])
        .flatMap((clause) => clause.types)
        .map(async (base) => {
          const declaration = this.reader
            .symbolOf(base.expression)
            ?.declarations?.find(ts.isInterfaceDeclaration);

          return (
            declaration &&
            this.properties(
              declaration,
              this.reader.bindTypeArguments(
                declaration.typeParameters,
                base.typeArguments,
                typeArguments,
              ),
            )
          );
        }),
    );
    if (!bases.every((base) => base !== undefined)) return undefined;

    return {
      shapes: Object.assign({}, ...bases.map((base) => base.shapes)),
      required: bases.flatMap((base) => base.required),
    };
  }

  private async shape(
    node: ts.TypeNode,
    typeArguments: TypeArguments,
  ): Promise<Shape | undefined> {
    if (ts.isParenthesizedTypeNode(node)) return this.shape(node.type, typeArguments);
    if (ts.isTypeOperatorNode(node)) return this.shape(node.type, typeArguments);
    if (ts.isTypeLiteralNode(node)) return this.object(node, typeArguments);
    if (ts.isUnionTypeNode(node)) return this.union(node, typeArguments);
    if (ts.isArrayTypeNode(node)) return this.list(node.elementType, typeArguments);
    if (ts.isLiteralTypeNode(node)) return new Choice([node]).shape();
    if (ts.isTypeReferenceNode(node)) {
      const shape = await this.referencedShape(node, typeArguments);
      if (shape) return shape;
    }
    const type = await this.reader.read(node, typeArguments);
    if (type === 'string' || type === 'number' || type === 'boolean') return { type };
    if (isSchema(type))
      return { ...json(type as unknown as Entity).shape, additionalProperties: false };
    if (Array.isArray(type) && type.length === 2)
      return (type[0] as SchemaView).getFields()[type[1] as string]?.shape;

    return undefined;
  }

  private async list(
    element: ts.TypeNode,
    typeArguments: TypeArguments,
  ): Promise<Shape | undefined> {
    const items = await this.shape(element, typeArguments);

    return items && { type: 'array', items };
  }

  private async union(
    node: ts.UnionTypeNode,
    typeArguments: TypeArguments,
  ): Promise<Shape | undefined> {
    const isNull = (one: ts.TypeNode) =>
      ts.isLiteralTypeNode(one) && one.literal.kind === ts.SyntaxKind.NullKeyword;
    const members = node.types.filter(
      (one) => !isNull(one) && one.kind !== ts.SyntaxKind.UndefinedKeyword,
    );
    const shape =
      members.length === 1
        ? await this.shape(members[0]!, typeArguments)
        : new Choice(members).shape();

    return shape && node.types.some(isNull) ? Shapes.nullable(shape) : shape;
  }

  /** A name TypeScript declares, or an alias or an interface of the project. */
  private async referencedShape(
    node: ts.TypeReferenceNode,
    typeArguments: TypeArguments,
  ): Promise<Shape | undefined> {
    const symbol = this.reader.symbolOf(node.typeName);
    const argument = symbol && typeArguments.get(symbol);
    if (argument) return this.shape(argument.node, argument.scope);

    const [first, second] = node.typeArguments ?? [];
    if (symbol && this.reader.isTypeScripts(symbol)) {
      if (symbol.name === 'Date') return { type: 'string', format: 'date-time' };
      if ((symbol.name === 'Array' || symbol.name === 'ReadonlyArray') && first)
        return this.list(first, typeArguments);
      const values =
        symbol.name === 'Record' && second
          ? await this.shape(second, typeArguments)
          : undefined;

      return values && { type: 'object', additionalProperties: values };
    }
    if (!symbol || symbol.flags & ts.SymbolFlags.Value) return undefined;
    const object = symbol.declarations?.find(ts.isInterfaceDeclaration);
    if (object)
      return this.object(
        object,
        this.reader.bindTypeArguments(
          object.typeParameters,
          node.typeArguments,
          typeArguments,
        ),
      );
    const alias = symbol.declarations?.find(ts.isTypeAliasDeclaration);

    return (
      alias &&
      this.shape(
        alias.type,
        this.reader.bindTypeArguments(
          alias.typeParameters,
          node.typeArguments,
          typeArguments,
        ),
      )
    );
  }
}
