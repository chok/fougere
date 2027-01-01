/** A signature, copied from the source as values: what a type names, and never what it means. */
import ts from '@typescript/typescript6';
import type { Field, SchemaView, TypeNode } from '@fougere/schema';
import {
  WrittenType,
  type DeclaredOutput,
  type DeclaredParam,
  type DeclaredType,
} from '@fougere/core/node';
import type { Modules } from '../program/Modules.js';
import { Origin } from '../program/Origin.js';
import type { TypeArguments } from './TypeArguments.js';
import { Choice } from './Choice.js';
import { isSchema } from './isSchema.js';
import { ShapeReader, type ObjectType } from './ShapeReader.js';

type Derivable = SchemaView & {
  partial(): SchemaView;
  pick(...fields: string[]): SchemaView;
  omit(...fields: string[]): SchemaView;
};

interface ReadType {
  /** Absent when the type is nothing: `void`, `undefined`. */
  type?: DeclaredType;
  optional?: true;
  nullable?: true;
}

export class TypeReader {
  /** The derivations of TypeScript an entity has one of its own for. */
  private static readonly UTILITIES: ReadonlySet<string> = new Set([
    'Partial',
    'Pick',
    'Omit',
  ]);

  private readonly unions = new WeakMap<object, readonly string[]>();
  private readonly objectTypes = new WeakMap<
    object,
    { node: ObjectType; typeArguments: TypeArguments }
  >();
  private readonly shapeReader = new ShapeReader(this);

  private readonly checker: ts.TypeChecker;

  constructor(
    private readonly program: ts.Program,
    private readonly modules: Modules,
  ) {
    this.checker = program.getTypeChecker();
  }

  async param(
    declaration: ts.ParameterDeclaration,
    typeArguments: TypeArguments,
  ): Promise<DeclaredParam> {
    const source = await this.readType(this.typeOf(declaration), typeArguments);
    const canBeAbsent =
      declaration.questionToken !== undefined || declaration.initializer !== undefined;

    const object =
      typeof source.type === 'object' ? this.objectTypes.get(source.type) : undefined;
    const type = object
      ? ((await this.shapeReader.schema(object.node, object.typeArguments)) ??
        source.type)
      : source.type;

    return (
      this.toDeclaredParam({
        ...source,
        type,
        ...(canBeAbsent ? { optional: true } : {}),
      }) ?? { raw: 'undefined' }
    );
  }

  /** What a method answers, past its promise. */
  async answer(
    node: ts.TypeNode | undefined,
    typeArguments: TypeArguments,
  ): Promise<DeclaredOutput | undefined> {
    if (!node) return undefined;
    const source = await this.readType(node, typeArguments);

    return this.toDeclaredParam({
      ...source,
      ...(source.type === undefined
        ? {}
        : { type: await this.describeObject(this.withoutRule(source.type)) }),
    }) as DeclaredOutput | undefined;
  }

  /** An object type of an answer, one or several, as the schema that says what of it goes out. */
  private async describeObject(type: DeclaredType): Promise<DeclaredType> {
    if (Array.isArray(type) && type.length === 1)
      return [await this.describeObject(type[0] as DeclaredType)] as DeclaredType;
    const object = typeof type === 'object' ? this.objectTypes.get(type) : undefined;

    return object
      ? ((await this.shapeReader.schema(object.node, object.typeArguments)) ?? type)
      : type;
  }

  /** The type as TypeScript would write it, where the source writes none. */
  nodeOf(type: ts.Type): ts.TypeNode | undefined {
    return this.checker.typeToTypeNode(type, undefined, ts.NodeBuilderFlags.NoTruncation);
  }

  private rawObject(
    source: ts.TypeNode,
    node: ObjectType,
    typeArguments: TypeArguments,
  ): DeclaredType {
    const raw = this.raw(source);
    this.objectTypes.set(raw, { node, typeArguments });

    return raw;
  }

  async read(
    node: ts.TypeNode,
    typeArguments: TypeArguments,
  ): Promise<DeclaredType | undefined> {
    return (await this.readType(node, typeArguments)).type;
  }

  /** Whether TypeScript's own library declares it, `Date` or `Record`. */
  isTypeScripts(symbol: ts.Symbol): boolean {
    return (symbol.declarations ?? []).some((one) =>
      this.program.isSourceFileDefaultLibrary(one.getSourceFile()),
    );
  }

  private typeOf(param: ts.ParameterDeclaration): ts.TypeNode {
    return (
      param.type ??
      ts.getJSDocType(param) ??
      this.nodeOf(this.checker.getTypeAtLocation(param))!
    );
  }

  private async readType(
    node: ts.TypeNode,
    typeArguments: TypeArguments,
  ): Promise<ReadType> {
    if (ts.isParenthesizedTypeNode(node)) return this.readType(node.type, typeArguments);
    if (ts.isUnionTypeNode(node)) return this.union(node, typeArguments);
    if (ts.isTypeReferenceNode(node)) return this.reference(node, typeArguments);
    if (
      node.kind === ts.SyntaxKind.VoidKeyword ||
      node.kind === ts.SyntaxKind.UndefinedKeyword
    )
      return {};

    const primitive = this.primitiveOf(node);
    if (primitive) return { type: primitive };
    if (ts.isArrayTypeNode(node))
      return { type: await this.listOf(node.elementType, typeArguments) };
    if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword)
      return this.readType(node.type, typeArguments);
    if (ts.isTypeLiteralNode(node))
      return { type: this.rawObject(node, node, typeArguments) };
    if (ts.isIndexedAccessTypeNode(node))
      return { type: await this.field(node, typeArguments) };
    if (ts.isIntersectionTypeNode(node)) {
      const members = await Promise.all(
        node.types.map((member) => this.readType(member, typeArguments)),
      );
      const branded = members.find(({ type }) => typeof type === 'string');
      if (branded) return branded;
    }

    return { type: this.raw(node) };
  }

  private async union(
    node: ts.UnionTypeNode,
    typeArguments: TypeArguments,
  ): Promise<ReadType> {
    const isNull = (one: ts.TypeNode) =>
      ts.isLiteralTypeNode(one) && one.literal.kind === ts.SyntaxKind.NullKeyword;
    const isAbsent = (one: ts.TypeNode) =>
      one.kind === ts.SyntaxKind.UndefinedKeyword ||
      one.kind === ts.SyntaxKind.VoidKeyword;
    const members = await Promise.all(
      node.types
        .filter((one) => !isNull(one) && !isAbsent(one))
        .map((one) => this.readType(one, typeArguments)),
    );
    const words = new Choice(
      node.types.filter((one) => !isNull(one) && !isAbsent(one)),
    ).field();
    const [only] = members;
    const schemas = members.flatMap(({ type }) => (isSchema(type) ? [type.name] : []));
    const isSamePrimitive =
      only && members.every(({ type }) => typeof type === 'string' && type === only.type);

    return {
      ...(words && node.types.length > 1
        ? { type: words }
        : members.length === 1 || isSamePrimitive
          ? only
          : { type: this.unionOf(node, schemas) }),
      ...(node.types.some(isAbsent) ? { optional: true } : {}),
      ...(node.types.some(isNull) ? { nullable: true } : {}),
    };
  }

  private unionOf(node: ts.UnionTypeNode, schemas: string[]): DeclaredType {
    const raw = this.raw(node);
    if (schemas.length > 0) this.unions.set(raw, schemas);

    return raw;
  }

  /** The schemas a type written as a union names, `Post | Comment`. */
  schemasOf(type: object): readonly string[] {
    return this.unions.get(type) ?? [];
  }

  private async reference(
    node: ts.TypeReferenceNode,
    typeArguments: TypeArguments,
  ): Promise<ReadType> {
    const symbol = this.symbolOf(node.typeName);
    const [declaration] = symbol?.declarations ?? [];
    if (!symbol || !declaration) return { type: this.raw(node) };

    const argument = typeArguments.get(symbol);
    if (argument) return this.readType(argument.node, argument.scope);

    const [first] = node.typeArguments ?? [];
    if (this.isTypeScripts(symbol)) {
      if (symbol.name === 'Promise')
        return first ? this.readType(first, typeArguments) : {};
      if (first && (symbol.name === 'Array' || symbol.name === 'ReadonlyArray'))
        return { type: await this.listOf(first, typeArguments) };
      if (first && TypeReader.UTILITIES.has(symbol.name))
        return { type: await this.applyUtility(symbol.name, first, node, typeArguments) };

      return { type: this.raw(node) };
    }

    if (symbol.flags & ts.SymbolFlags.Value) {
      const type = await this.value(symbol, node, typeArguments);
      if (type) return { type };
    }
    if (ts.isInterfaceDeclaration(declaration))
      return {
        type: this.rawObject(
          node,
          declaration,
          this.bindTypeArguments(
            declaration.typeParameters,
            node.typeArguments,
            typeArguments,
          ),
        ),
      };
    if (!ts.isTypeAliasDeclaration(declaration)) return { type: this.raw(node) };

    return this.readType(
      declaration.type,
      this.bindTypeArguments(
        declaration.typeParameters,
        node.typeArguments,
        typeArguments,
      ),
    );
  }

  /** What the value of the same name is: a schema, a type written as a value, or the function that writes one. */
  private async value(
    symbol: ts.Symbol,
    node: ts.TypeReferenceNode,
    typeArguments: TypeArguments,
  ): Promise<DeclaredType | undefined> {
    const value = await this.modules.valueOf(symbol);
    if (isSchema(value)) return value;
    if (WrittenType.isMarker(value)) return value;
    if (typeof value !== 'function' || symbol.flags & ts.SymbolFlags.Class)
      return undefined;

    const sources = await Promise.all(
      (node.typeArguments ?? []).map((argument) =>
        this.readType(argument, typeArguments),
      ),
    );
    const args = sources.flatMap(({ type }) => (isSchema(type) ? [type] : []));
    const result: unknown = value(...args);

    if (!WrittenType.isMarker(result)) return undefined;
    const type: TypeNode = { of: result.of, args };
    Origin.recordCall(type, symbol);

    return type;
  }

  private async listOf(
    element: ts.TypeNode,
    typeArguments: TypeArguments,
  ): Promise<DeclaredType> {
    const { type } = await this.readType(element, typeArguments);
    const isListable =
      type !== undefined &&
      (isSchema(type) ||
        typeof type === 'string' ||
        this.isField(type) ||
        (typeof type === 'object' && 'raw' in type));

    return isListable ? [type] : [this.raw(element)];
  }

  /** `Partial<Post>`, `Pick<Post, 'title'>` and `Omit<Post, 'title'>`, each the derivation an entity has for it. */
  private async applyUtility(
    utility: string,
    of: ts.TypeNode,
    node: ts.TypeReferenceNode,
    typeArguments: TypeArguments,
  ): Promise<DeclaredType> {
    const { type } = await this.readType(of, typeArguments);
    if (!isSchema(type)) return this.raw(node);

    const schema = type as Derivable;
    if (utility === 'Partial') return schema.partial();
    const fields = this.namesIn(node.typeArguments?.[1]);
    if (!fields) return this.raw(node);

    return utility === 'Pick' ? schema.pick(...fields) : schema.omit(...fields);
  }

  private async field(
    node: ts.IndexedAccessTypeNode,
    typeArguments: TypeArguments,
  ): Promise<DeclaredType> {
    const { indexType } = node;
    const { type } = await this.readType(node.objectType, typeArguments);
    const fieldName =
      ts.isLiteralTypeNode(indexType) && ts.isStringLiteral(indexType.literal)
        ? indexType.literal.text
        : undefined;

    return fieldName !== undefined && isSchema(type) && fieldName in type.getFields()
      ? [type, fieldName]
      : this.raw(node);
  }

  /** What each parameter of a generic stands for. */
  bindTypeArguments(
    params: readonly ts.TypeParameterDeclaration[] | undefined,
    args: readonly ts.TypeNode[] | undefined,
    scope: TypeArguments,
  ): TypeArguments {
    return new Map(
      (params ?? []).flatMap((param, at) => {
        const node = args?.[at] ?? param.default;
        const symbol = this.checker.getSymbolAtLocation(param.name);

        return node && symbol ? [[symbol, { node, scope }] as const] : [];
      }),
    );
  }

  /** The declaration a name stands for, past its imports. */
  symbolOf(name: ts.Node): ts.Symbol | undefined {
    const symbol =
      (name as ts.Node & { symbol?: ts.Symbol }).symbol ??
      this.checker.getSymbolAtLocation(name);

    return symbol && symbol.flags & ts.SymbolFlags.Alias
      ? this.checker.getAliasedSymbol(symbol)
      : symbol;
  }

  private raw(node: ts.TypeNode): { raw: string } {
    const source = node.getSourceFile();
    if (source) return { raw: node.getText(source) };

    return {
      raw: ts
        .createPrinter()
        .printNode(
          ts.EmitHint.Unspecified,
          node,
          ts.createSourceFile('', '', ts.ScriptTarget.Latest),
        ),
    };
  }

  /** The names a union of string literals spells, `'title' | 'body'`. */
  private namesIn(node: ts.TypeNode | undefined): string[] | undefined {
    const members =
      node && ts.isUnionTypeNode(node) ? [...node.types] : node ? [node] : [];
    const names = members.flatMap((member) =>
      ts.isLiteralTypeNode(member) && ts.isStringLiteral(member.literal)
        ? [member.literal.text]
        : [],
    );

    return names.length > 0 && names.length === members.length ? names : undefined;
  }

  private isField(value: unknown): value is Field {
    return typeof value === 'object' && value !== null && 'shape' in value;
  }

  /** An answer is a word or a number: which ones it may be is a rule on what arrives. */
  private withoutRule(type: DeclaredType): DeclaredType {
    if (Array.isArray(type) && type.length === 1)
      return [this.withoutRule(type[0] as DeclaredType)] as DeclaredType;
    if (!this.isField(type)) return type;

    return type.shape.type === 'string' ? 'string' : 'number';
  }

  private primitiveOf(node: ts.TypeNode): 'string' | 'number' | 'boolean' | undefined {
    switch (ts.isLiteralTypeNode(node) ? node.literal.kind : node.kind) {
      case ts.SyntaxKind.StringKeyword:
      case ts.SyntaxKind.StringLiteral:
        return 'string';
      case ts.SyntaxKind.NumberKeyword:
      case ts.SyntaxKind.NumericLiteral:
        return 'number';
      case ts.SyntaxKind.BooleanKeyword:
      case ts.SyntaxKind.TrueKeyword:
      case ts.SyntaxKind.FalseKeyword:
        return 'boolean';
      default:
        return undefined;
    }
  }

  /** The type alone, or with what `?` and `null` say of it. */
  private toDeclaredParam({
    type,
    optional,
    nullable,
  }: ReadType): DeclaredParam | undefined {
    if (type === undefined) return undefined;

    return optional || nullable
      ? { type, ...(optional ? { optional } : {}), ...(nullable ? { nullable } : {}) }
      : type;
  }
}
