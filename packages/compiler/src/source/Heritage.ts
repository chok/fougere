import ts from '@typescript/typescript6';
import type { Extended } from '@fougere/core/descriptor';
import { NO_TYPE_ARGUMENTS, type TypeArguments } from '../type/TypeArguments.js';
import type { ScannedClass } from './ScannedClass.js';

type Class = Extended[number];

/** A class on the way up, and what stands for its type parameters there. */
interface Ancestor {
  declaration: ts.ClassDeclaration;
  typeArguments: TypeArguments;
}

/** What a class is built on, climbed from base to base. */
export class Heritage {
  constructor(private readonly scanned: ScannedClass) {}

  /** What a class extends — `@extends {Crud<Note>}` in JavaScript, which has no type arguments. */
  static baseOf(
    declaration: ts.ClassDeclaration,
  ): ts.ExpressionWithTypeArguments | undefined {
    const tag = ts.getJSDocAugmentsTag(declaration);
    if (tag) return tag.class;

    return declaration.heritageClauses?.find(
      (clause) => clause.token === ts.SyntaxKind.ExtendsKeyword,
    )?.types[0];
  }

  /** The class above, `undefined` for one with no base or whose base is no class written by name. */
  parentOf({
    declaration,
    typeArguments,
  }: Ancestor): (Ancestor & { symbol: ts.Symbol }) | undefined {
    const { types } = this.scanned;
    const base = Heritage.baseOf(declaration);
    const symbol = base && types.symbolOf(base.expression);
    const parent = symbol?.declarations?.find(ts.isClassDeclaration);

    return (
      base &&
      symbol &&
      parent && {
        symbol,
        declaration: parent,
        typeArguments: types.bindTypeArguments(
          parent.typeParameters,
          base.typeArguments,
          typeArguments,
        ),
      }
    );
  }

  /**
   * The highest generic class it is built on, with its arguments, as values.
   * Ex: `PostHandler extends PostRepository`, itself a `Repository<Post>` → `[Repository, Post]`.
   */
  async genericBase(): Promise<Extended | undefined> {
    const { declaration } = this.scanned;
    const visited = new Set<ts.ClassDeclaration>();
    let current: Ancestor | undefined = declaration && {
      declaration,
      typeArguments: NO_TYPE_ARGUMENTS,
    };
    let found: Extended | undefined;

    while (current && !visited.has(current.declaration)) {
      visited.add(current.declaration);
      const parent = this.parentOf(current);
      if (parent)
        found =
          (await this.resolveBase(
            parent.symbol,
            Heritage.baseOf(current.declaration)?.typeArguments,
            current.typeArguments,
          )) ?? found;
      current = parent;
    }

    return found;
  }

  private async resolveBase(
    base: ts.Symbol,
    args: readonly ts.TypeNode[] = [],
    typeArguments: TypeArguments,
  ): Promise<Extended | undefined> {
    if (args.length === 0) return undefined;
    const [ctor, ...subjects] = await Promise.all([
      this.scanned.modules.valueOf(base),
      ...args.map((one) => this.resolveClass(one, typeArguments)),
    ]);

    return this.isClass(ctor) && subjects.every((subject) => this.isClass(subject))
      ? [ctor, ...subjects]
      : undefined;
  }

  private async resolveClass(
    node: ts.TypeNode,
    typeArguments: TypeArguments,
  ): Promise<unknown> {
    const symbol = ts.isTypeReferenceNode(node)
      ? this.scanned.types.symbolOf(node.typeName)
      : undefined;
    if (!symbol) return undefined;
    const argument = typeArguments.get(symbol);
    if (argument) return this.resolveClass(argument.node, argument.scope);
    if (symbol.flags & ts.SymbolFlags.Value) return this.scanned.modules.valueOf(symbol);
    const alias = symbol.declarations?.find(ts.isTypeAliasDeclaration);

    return alias && this.resolveClass(alias.type, typeArguments);
  }

  private isClass(value: unknown): value is Class {
    return typeof value === 'function' && value.prototype !== undefined;
  }
}
