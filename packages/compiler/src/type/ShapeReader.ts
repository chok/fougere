import ts from '@typescript/typescript6';
import { Field, json, Schema, Shapes, type Entity, type SchemaView, type Shape } from '@fougere/schema';
import type { Bound } from './Bound.js';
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
  constructor(private readonly reader: TypeReader, private readonly around: readonly ObjectType[] = []) {}

  /**
   * Nothing when one of its properties is no data, a function for one.
   * Ex: `{ email: string; age?: number }` → `email` required, `age` a number.
   */
  async schema(node: ObjectType, bound: Bound): Promise<SchemaView | undefined> {
    const read = await this.properties(node, bound);

    return read && Schema.of({
      fields: Object.fromEntries(Object.entries(read.shapes).map(([name, shape]) =>
        [name, new Field({ shape, ...(read.required.includes(name) ? {} : { lifecycle: { create: 'optional' } }) }, name)])),
    });
  }

  private async object(node: ObjectType, bound: Bound): Promise<Shape | undefined> {
    const read = await this.properties(node, bound);

    return read && { type: 'object', properties: read.shapes, ...(read.required.length > 0 ? { required: read.required } : {}), additionalProperties: false };
  }

  /** Nothing for a type that holds itself, which no finite schema writes. */
  private async properties(node: ObjectType, bound: Bound): Promise<Properties | undefined> {
    if (this.around.includes(node)) return undefined;
    const inside = new ShapeReader(this.reader, [...this.around, node]);
    const above = ts.isInterfaceDeclaration(node) ? await inside.extended(node, bound) : { shapes: {}, required: [] };
    if (!above) return undefined;
    const { shapes } = above;
    const required = above.required.filter((name) => !node.members.some((member) => member.name?.getText() === name));
    for (const member of node.members) {
      if (!ts.isPropertySignature(member) || !member.type || !(ts.isIdentifier(member.name) || ts.isStringLiteral(member.name))) return undefined;
      const shape = await inside.shape(member.type, bound);
      if (!shape) return undefined;

      shapes[member.name.text] = shape;
      if (!member.questionToken) required.push(member.name.text);
    }

    return { shapes, required };
  }

  /** What an interface takes from those it extends. */
  private async extended(node: ts.InterfaceDeclaration, bound: Bound): Promise<Properties | undefined> {
    const bases = await Promise.all((node.heritageClauses ?? []).flatMap((clause) => clause.types).map(async (base) => {
      const declared = this.reader.symbolOf(base.expression)?.declarations?.find(ts.isInterfaceDeclaration);

      return declared && this.properties(declared, this.reader.bind(declared.typeParameters, base.typeArguments, bound));
    }));
    if (!bases.every((base) => base !== undefined)) return undefined;

    return { shapes: Object.assign({}, ...bases.map((base) => base.shapes)), required: bases.flatMap((base) => base.required) };
  }

  private async shape(node: ts.TypeNode, bound: Bound): Promise<Shape | undefined> {
    if (ts.isParenthesizedTypeNode(node)) return this.shape(node.type, bound);
    if (ts.isTypeOperatorNode(node)) return this.shape(node.type, bound);
    if (ts.isTypeLiteralNode(node)) return this.object(node, bound);
    if (ts.isUnionTypeNode(node)) return this.union(node, bound);
    if (ts.isArrayTypeNode(node)) return this.list(node.elementType, bound);
    if (ts.isLiteralTypeNode(node)) return new Choice([node]).shape();
    if (ts.isTypeReferenceNode(node)) {
      const named = await this.named(node, bound);
      if (named) return named;
    }
    const type = await this.reader.read(node, bound);
    if (type === 'string' || type === 'number' || type === 'boolean') return { type };
    if (isSchema(type)) return { ...json(type as unknown as Entity).shape, additionalProperties: false } as Shape;
    if (Array.isArray(type) && type.length === 2) return (type[0] as SchemaView).getFields()[type[1] as string]?.shape;

    return undefined;
  }

  private async list(element: ts.TypeNode, bound: Bound): Promise<Shape | undefined> {
    const items = await this.shape(element, bound);

    return items && { type: 'array', items } as Shape;
  }

  private async union(node: ts.UnionTypeNode, bound: Bound): Promise<Shape | undefined> {
    const isNull = (one: ts.TypeNode) => ts.isLiteralTypeNode(one) && one.literal.kind === ts.SyntaxKind.NullKeyword;
    const members = node.types.filter((one) => !isNull(one) && one.kind !== ts.SyntaxKind.UndefinedKeyword);
    const shape = members.length === 1 ? await this.shape(members[0]!, bound) : new Choice(members).shape();

    return shape && node.types.some(isNull) ? Shapes.nullable(shape) : shape;
  }

  /** A name TypeScript declares, or an alias or an interface of the project. */
  private async named(node: ts.TypeReferenceNode, bound: Bound): Promise<Shape | undefined> {
    const symbol = this.reader.symbolOf(node.typeName);
    const argument = symbol && bound.get(symbol);
    if (argument) return this.shape(argument.node, argument.within);

    const [first, second] = node.typeArguments ?? [];
    if (symbol && this.reader.isTypeScripts(symbol)) {
      if (symbol.name === 'Date') return { type: 'string', format: 'date-time' };
      if ((symbol.name === 'Array' || symbol.name === 'ReadonlyArray') && first) return this.list(first, bound);
      const values = symbol.name === 'Record' && second ? await this.shape(second, bound) : undefined;

      return values && { type: 'object', additionalProperties: values } as Shape;
    }
    if (!symbol || symbol.flags & ts.SymbolFlags.Value) return undefined;
    const object = symbol.declarations?.find(ts.isInterfaceDeclaration);
    if (object) return this.object(object, this.reader.bind(object.typeParameters, node.typeArguments, bound));
    const alias = symbol.declarations?.find(ts.isTypeAliasDeclaration);

    return alias && this.shape(alias.type, this.reader.bind(alias.typeParameters, node.typeArguments, bound));
  }
}
