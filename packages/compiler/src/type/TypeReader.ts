/** A signature, copied from the source as values: what a type names, and never what it means. */
import ts from '@typescript/typescript6';
import type { Field, SchemaView, TypeNode } from '@fougere/schema';
import { isTypeNode, type DeclaredOutput, type DeclaredParam, type DeclaredType } from '@fougere/core/node';
import type { Modules } from '../program/Modules.js';
import { Origin } from '../program/Origin.js';
import type { Bound } from './Bound.js';
import { Choice } from './Choice.js';
import { isSchema } from './isSchema.js';
import { ShapeReader, type ObjectType } from './ShapeReader.js';

type Derivable = SchemaView & { partial(): SchemaView; pick(...fields: string[]): SchemaView; omit(...fields: string[]): SchemaView };

interface Written {
  /** Absent when the type is nothing: `void`, `undefined`. */
  type?: DeclaredType;
  optional?: true;
  nullable?: true;
}

export class TypeReader {
  /** The derivations of TypeScript an entity has one of its own for. */
  private static readonly UTILITIES: ReadonlySet<string> = new Set(['Partial', 'Pick', 'Omit']);

  private readonly unions = new WeakMap<object, readonly string[]>();
  private readonly inPlace = new WeakMap<object, { node: ObjectType; bound: Bound }>();
  private readonly shapes = new ShapeReader(this);

  private readonly checker: ts.TypeChecker;

  constructor(private readonly program: ts.Program, private readonly modules: Modules) {
    this.checker = program.getTypeChecker();
  }

  async param(declared: ts.ParameterDeclaration, bound: Bound): Promise<DeclaredParam> {
    const written = await this.written(this.typeOf(declared), bound);
    const absent = declared.questionToken !== undefined || declared.initializer !== undefined;

    const object = typeof written.type === 'object' ? this.inPlace.get(written.type) : undefined;
    const type = object ? await this.shapes.schema(object.node, object.bound) ?? written.type : written.type;

    return this.wrapped({ ...written, type, ...(absent ? { optional: true } : {}) }) ?? { raw: 'undefined' };
  }

  /** What a method answers, past its promise. */
  async answer(node: ts.TypeNode | undefined, bound: Bound): Promise<DeclaredOutput | undefined> {
    if (!node) return undefined;
    const written = await this.written(node, bound);

    return this.wrapped({ ...written, ...(written.type === undefined ? {} : { type: await this.described(this.withoutRule(written.type)) }) }) as DeclaredOutput | undefined;
  }

  /** An object type of an answer, one or several, as the schema that says what of it goes out. */
  private async described(type: DeclaredType): Promise<DeclaredType> {
    if (Array.isArray(type) && type.length === 1) return [await this.described(type[0] as DeclaredType)] as DeclaredType;
    const object = typeof type === 'object' ? this.inPlace.get(type) : undefined;

    return object ? await this.shapes.schema(object.node, object.bound) ?? type : type;
  }

  /** The type as TypeScript would write it, where the source writes none. */
  nodeOf(type: ts.Type): ts.TypeNode | undefined {
    return this.checker.typeToTypeNode(type, undefined, ts.NodeBuilderFlags.NoTruncation);
  }

  private objectAt(written: ts.TypeNode, node: ObjectType, bound: Bound): DeclaredType {
    const raw = this.raw(written);
    this.inPlace.set(raw, { node, bound });

    return raw;
  }

  async read(node: ts.TypeNode, bound: Bound): Promise<DeclaredType | undefined> {
    return (await this.written(node, bound)).type;
  }

  /** Whether TypeScript's own library declares it, `Date` or `Record`. */
  isTypeScripts(symbol: ts.Symbol): boolean {
    return (symbol.declarations ?? []).some((one) => this.program.isSourceFileDefaultLibrary(one.getSourceFile()));
  }

  private typeOf(param: ts.ParameterDeclaration): ts.TypeNode {
    return param.type ?? ts.getJSDocType(param) ?? this.nodeOf(this.checker.getTypeAtLocation(param))!;
  }

  private async written(node: ts.TypeNode, bound: Bound): Promise<Written> {
    if (ts.isParenthesizedTypeNode(node)) return this.written(node.type, bound);
    if (ts.isUnionTypeNode(node)) return this.union(node, bound);
    if (ts.isTypeReferenceNode(node)) return this.reference(node, bound);
    if (node.kind === ts.SyntaxKind.VoidKeyword || node.kind === ts.SyntaxKind.UndefinedKeyword) return {};

    const primitive = this.primitiveOf(node);
    if (primitive) return { type: primitive };
    if (ts.isArrayTypeNode(node)) return { type: await this.listOf(node.elementType, bound) };
    if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword) return this.written(node.type, bound);
    if (ts.isTypeLiteralNode(node)) return { type: this.objectAt(node, node, bound) };
    if (ts.isIndexedAccessTypeNode(node)) return { type: await this.field(node, bound) };
    if (ts.isIntersectionTypeNode(node)) {
      const members = await Promise.all(node.types.map((member) => this.written(member, bound)));
      const branded = members.find(({ type }) => typeof type === 'string');
      if (branded) return branded;
    }

    return { type: this.raw(node) };
  }

  private async union(node: ts.UnionTypeNode, bound: Bound): Promise<Written> {
    const isNull = (one: ts.TypeNode) => ts.isLiteralTypeNode(one) && one.literal.kind === ts.SyntaxKind.NullKeyword;
    const isAbsent = (one: ts.TypeNode) => one.kind === ts.SyntaxKind.UndefinedKeyword || one.kind === ts.SyntaxKind.VoidKeyword;
    const members = await Promise.all(node.types.filter((one) => !isNull(one) && !isAbsent(one)).map((one) => this.written(one, bound)));
    const words = new Choice(node.types.filter((one) => !isNull(one) && !isAbsent(one))).field();
    const [only] = members;
    const schemas = members.flatMap(({ type }) => (isSchema(type) ? [type.name] : []));
    const same = only && members.every(({ type }) => typeof type === 'string' && type === only.type);

    return {
      ...(words && node.types.length > 1 ? { type: words } : members.length === 1 || same ? only : { type: this.unionOf(node, schemas) }),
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

  private async reference(node: ts.TypeReferenceNode, bound: Bound): Promise<Written> {
    const symbol = this.symbolOf(node.typeName);
    const [declared] = symbol?.declarations ?? [];
    if (!symbol || !declared) return { type: this.raw(node) };

    const argument = bound.get(symbol);
    if (argument) return this.written(argument.node, argument.within);

    const [first] = node.typeArguments ?? [];
    if (this.isTypeScripts(symbol)) {
      if (symbol.name === 'Promise') return first ? this.written(first, bound) : {};
      if (first && (symbol.name === 'Array' || symbol.name === 'ReadonlyArray')) return { type: await this.listOf(first, bound) };
      if (first && TypeReader.UTILITIES.has(symbol.name)) return { type: await this.derived(symbol.name, first, node, bound) };

      return { type: this.raw(node) };
    }

    if (symbol.flags & ts.SymbolFlags.Value) {
      const type = await this.value(symbol, node, bound);
      if (type) return { type };
    }
    if (ts.isInterfaceDeclaration(declared)) return { type: this.objectAt(node, declared, this.bind(declared.typeParameters, node.typeArguments, bound)) };
    if (!ts.isTypeAliasDeclaration(declared)) return { type: this.raw(node) };

    return this.written(declared.type, this.bind(declared.typeParameters, node.typeArguments, bound));
  }

  /** What the value of the same name is: a schema, a type written as a value, or the function that writes one. */
  private async value(symbol: ts.Symbol, node: ts.TypeReferenceNode, bound: Bound): Promise<DeclaredType | undefined> {
    const value = await this.modules.valueOf(symbol);
    if (isSchema(value)) return value;
    if (isTypeNode(value)) return value;
    if (typeof value !== 'function' || symbol.flags & ts.SymbolFlags.Class) return undefined;

    const read = await Promise.all((node.typeArguments ?? []).map((argument) => this.written(argument, bound)));
    const args = read.flatMap(({ type }) => (isSchema(type) ? [type] : []));
    const called: unknown = (value as (...schemas: SchemaView[]) => unknown)(...args);

    if (!isTypeNode(called)) return undefined;
    const type: TypeNode = { of: called.of, args };
    Origin.answered(type, symbol);

    return type;
  }

  private async listOf(element: ts.TypeNode, bound: Bound): Promise<DeclaredType> {
    const { type } = await this.written(element, bound);
    const each = type !== undefined && (isSchema(type) || typeof type === 'string' || this.isField(type) || (typeof type === 'object' && 'raw' in type));

    return each ? [type] as DeclaredType : [this.raw(element)];
  }

  /** `Partial<Post>`, `Pick<Post, 'title'>` and `Omit<Post, 'title'>`, each the derivation an entity has for it. */
  private async derived(utility: string, of: ts.TypeNode, node: ts.TypeReferenceNode, bound: Bound): Promise<DeclaredType> {
    const { type } = await this.written(of, bound);
    if (!isSchema(type)) return this.raw(node);

    const schema = type as Derivable;
    if (utility === 'Partial') return schema.partial();
    const fields = this.namesIn(node.typeArguments?.[1]);
    if (!fields) return this.raw(node);

    return utility === 'Pick' ? schema.pick(...fields) : schema.omit(...fields);
  }

  private async field(node: ts.IndexedAccessTypeNode, bound: Bound): Promise<DeclaredType> {
    const { indexType } = node;
    const { type } = await this.written(node.objectType, bound);
    const named = ts.isLiteralTypeNode(indexType) && ts.isStringLiteral(indexType.literal) ? indexType.literal.text : undefined;

    return named !== undefined && isSchema(type) && named in type.getFields() ? [type, named] : this.raw(node);
  }

  /** What each parameter of a generic stands for. */
  bind(params: readonly ts.TypeParameterDeclaration[] | undefined, args: readonly ts.TypeNode[] | undefined, within: Bound): Bound {
    return new Map((params ?? []).flatMap((param, at) => {
      const node = args?.[at] ?? param.default;
      const symbol = this.checker.getSymbolAtLocation(param.name);

      return node && symbol ? [[symbol, { node, within }] as const] : [];
    }));
  }

  /** The declaration a name stands for, past its imports. */
  symbolOf(name: ts.Node): ts.Symbol | undefined {
    const symbol = (name as ts.Node & { symbol?: ts.Symbol }).symbol ?? this.checker.getSymbolAtLocation(name);

    return symbol && symbol.flags & ts.SymbolFlags.Alias ? this.checker.getAliasedSymbol(symbol) : symbol;
  }

  private raw(node: ts.TypeNode): { raw: string } {
    const source = node.getSourceFile();
    if (source) return { raw: node.getText(source) };

    return { raw: ts.createPrinter().printNode(ts.EmitHint.Unspecified, node, ts.createSourceFile('', '', ts.ScriptTarget.Latest)) };
  }

  /** The names a union of string literals spells, `'title' | 'body'`. */
  private namesIn(node: ts.TypeNode | undefined): string[] | undefined {
    const members = node && ts.isUnionTypeNode(node) ? [...node.types] : node ? [node] : [];
    const names = members.flatMap((member) => (ts.isLiteralTypeNode(member) && ts.isStringLiteral(member.literal) ? [member.literal.text] : []));

    return names.length > 0 && names.length === members.length ? names : undefined;
  }

  private isField(value: unknown): value is Field {
    return typeof value === 'object' && value !== null && 'shape' in value;
  }

  /** An answer is a word or a number: which ones it may be is a rule on what arrives. */
  private withoutRule(type: DeclaredType): DeclaredType {
    if (Array.isArray(type) && type.length === 1) return [this.withoutRule(type[0] as DeclaredType)] as DeclaredType;
    if (!this.isField(type)) return type;

    return type.shape.type === 'string' ? 'string' : 'number';
  }

  private primitiveOf(node: ts.TypeNode): 'string' | 'number' | 'boolean' | undefined {
    switch (ts.isLiteralTypeNode(node) ? node.literal.kind : node.kind) {
      case ts.SyntaxKind.StringKeyword:
      case ts.SyntaxKind.StringLiteral: return 'string';
      case ts.SyntaxKind.NumberKeyword:
      case ts.SyntaxKind.NumericLiteral: return 'number';
      case ts.SyntaxKind.BooleanKeyword:
      case ts.SyntaxKind.TrueKeyword:
      case ts.SyntaxKind.FalseKeyword: return 'boolean';
      default: return undefined;
    }
  }

  /** The type alone, or with what `?` and `null` say of it. */
  private wrapped({ type, optional, nullable }: Written): DeclaredParam | undefined {
    if (type === undefined) return undefined;

    return optional || nullable ? { type, ...(optional ? { optional } : {}), ...(nullable ? { nullable } : {}) } : type;
  }
}
