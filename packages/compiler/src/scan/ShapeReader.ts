import type ts from '@typescript/typescript6';
import { Field, json, oneOf, Schema, Shapes, type Entity, type SchemaView, type Shape } from '@fougere/schema';
import { getTS } from './TypeProgram.js';
import { isSchema, type Bound, type TypeReader } from './TypeReader.js';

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
    const typescript = getTS();
    const inside = new ShapeReader(this.reader, [...this.around, node]);
    const above = typescript.isInterfaceDeclaration(node) ? await inside.extended(node, bound) : { shapes: {}, required: [] };
    if (!above) return undefined;
    const { shapes } = above;
    const required = above.required.filter((name) => !node.members.some((member) => member.name?.getText() === name));
    for (const member of node.members) {
      if (!typescript.isPropertySignature(member) || !member.type || !(typescript.isIdentifier(member.name) || typescript.isStringLiteral(member.name))) return undefined;
      const shape = await inside.shape(member.type, bound);
      if (!shape) return undefined;

      shapes[member.name.text] = shape;
      if (!member.questionToken) required.push(member.name.text);
    }

    return { shapes, required };
  }

  /** What an interface takes from those it extends. */
  private async extended(node: ts.InterfaceDeclaration, bound: Bound): Promise<Properties | undefined> {
    const typescript = getTS();
    const bases = await Promise.all((node.heritageClauses ?? []).flatMap((clause) => clause.types).map(async (base) => {
      const declared = this.reader.symbolOf(base.expression)?.declarations?.find(typescript.isInterfaceDeclaration);

      return declared && this.properties(declared, this.reader.bind(declared.typeParameters, base.typeArguments, bound));
    }));
    if (!bases.every((base) => base !== undefined)) return undefined;

    return { shapes: Object.assign({}, ...bases.map((base) => base.shapes)), required: bases.flatMap((base) => base.required) };
  }

  private async shape(node: ts.TypeNode, bound: Bound): Promise<Shape | undefined> {
    const typescript = getTS();
    if (typescript.isParenthesizedTypeNode(node)) return this.shape(node.type, bound);
    if (typescript.isTypeOperatorNode(node)) return this.shape(node.type, bound);
    if (typescript.isTypeLiteralNode(node)) return this.object(node, bound);
    if (typescript.isUnionTypeNode(node)) return this.union(node, bound);
    if (typescript.isArrayTypeNode(node)) return this.list(node.elementType, bound);
    if (typescript.isLiteralTypeNode(node)) return wordsOf([node]);
    if (typescript.isTypeReferenceNode(node)) {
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
    const typescript = getTS();
    const isNull = (one: ts.TypeNode) => typescript.isLiteralTypeNode(one) && one.literal.kind === typescript.SyntaxKind.NullKeyword;
    const members = node.types.filter((one) => !isNull(one) && one.kind !== typescript.SyntaxKind.UndefinedKeyword);
    const shape = members.length === 1 ? await this.shape(members[0]!, bound) : wordsOf(members);

    return shape && node.types.some(isNull) ? Shapes.nullable(shape) : shape;
  }

  /** A name TypeScript declares, or an alias or an interface of the project. */
  private async named(node: ts.TypeReferenceNode, bound: Bound): Promise<Shape | undefined> {
    const typescript = getTS();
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
    if (!symbol || symbol.flags & typescript.SymbolFlags.Value) return undefined;
    const object = symbol.declarations?.find(typescript.isInterfaceDeclaration);
    if (object) return this.object(object, this.reader.bind(object.typeParameters, node.typeArguments, bound));
    const alias = symbol.declarations?.find(typescript.isTypeAliasDeclaration);

    return alias && this.shape(alias.type, this.reader.bind(alias.typeParameters, node.typeArguments, bound));
  }
}

/** A choice between literals of one kind, `'small' | 'large'`. */
function wordsOf(members: readonly ts.TypeNode[]): Shape | undefined {
  const typescript = getTS();
  const values = members.map((member): string | number | boolean | undefined => {
    if (!typescript.isLiteralTypeNode(member)) return undefined;
    const { literal } = member;
    if (typescript.isStringLiteral(literal)) return literal.text;
    if (typescript.isNumericLiteral(literal)) return Number(literal.text);

    return { [typescript.SyntaxKind.TrueKeyword]: true, [typescript.SyntaxKind.FalseKeyword]: false }[literal.kind as number];
  });
  const [kind, ...others] = new Set(values.map((value) => typeof value));

  return others.length === 0 && (kind === 'string' || kind === 'number' || kind === 'boolean') ? { type: kind, enum: values } as Shape : undefined;
}

/** A parameter that is a choice between words or numbers, as an entity writes it: `oneOf('small', 'large')`. */
export function choiceOf(members: readonly ts.TypeNode[]): Field | undefined {
  const values = wordsOf(members)?.enum as [string, ...string[]] | undefined;

  return values && typeof values[0] !== 'boolean' ? oneOf(...values) : undefined;
}
