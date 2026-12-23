import ts from '@typescript/typescript6';
import type { Extended } from '@fougere/core/descriptor';
import { UNBOUND, type Bound } from '../type/Bound.js';
import type { ScannedClass } from './ScannedClass.js';

type Class = Extended[number];

/** A class on the way up, and what stands for its type parameters there. */
interface Climbed {
  declaration: ts.ClassDeclaration;
  bound: Bound;
}

/** What a class is built on, climbed from base to base. */
export class Heritage {
  constructor(private readonly scanned: ScannedClass) {}

  /** What a class extends — `@extends {Crud<Note>}` in JavaScript, which has no type arguments. */
  static baseOf(declaration: ts.ClassDeclaration): ts.ExpressionWithTypeArguments | undefined {
    const tag = ts.getJSDocAugmentsTag(declaration);
    if (tag) return tag.class as ts.ExpressionWithTypeArguments;

    return declaration.heritageClauses?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)?.types[0];
  }

  /** The class above, `undefined` for one with no base or whose base is no class written by name. */
  above({ declaration, bound }: Climbed): (Climbed & { symbol: ts.Symbol }) | undefined {
    const { types } = this.scanned;
    const base = Heritage.baseOf(declaration);
    const symbol = base && types.symbolOf(base.expression);
    const above = symbol?.declarations?.find(ts.isClassDeclaration);

    return base && symbol && above && { symbol, declaration: above, bound: types.bind(above.typeParameters, base.typeArguments, bound) };
  }

  /**
   * The highest generic class it is built on, with its arguments, as values.
   * Ex: `PostHandler extends PostRepository`, itself a `Repository<Post>` → `[Repository, Post]`.
   */
  async extended(): Promise<Extended | undefined> {
    const { declaration } = this.scanned;
    const climbed = new Set<ts.ClassDeclaration>();
    let at: Climbed | undefined = declaration && { declaration, bound: UNBOUND };
    let highest: Extended | undefined;

    while (at && !climbed.has(at.declaration)) {
      climbed.add(at.declaration);
      const above = this.above(at);
      if (above) highest = await this.built(above.symbol, Heritage.baseOf(at.declaration)?.typeArguments, at.bound) ?? highest;
      at = above;
    }

    return highest;
  }

  private async built(base: ts.Symbol, args: readonly ts.TypeNode[] = [], bound: Bound): Promise<Extended | undefined> {
    if (args.length === 0) return undefined;
    const [ctor, ...subjects] = await Promise.all([this.scanned.modules.valueOf(base), ...args.map((one) => this.classNamed(one, bound))]);

    return this.isClass(ctor) && subjects.every((subject) => this.isClass(subject)) ? [ctor, ...subjects as Class[]] : undefined;
  }

  private async classNamed(node: ts.TypeNode, bound: Bound): Promise<unknown> {
    const symbol = ts.isTypeReferenceNode(node) ? this.scanned.types.symbolOf(node.typeName) : undefined;
    if (!symbol) return undefined;
    const argument = bound.get(symbol);
    if (argument) return this.classNamed(argument.node, argument.within);
    if (symbol.flags & ts.SymbolFlags.Value) return this.scanned.modules.valueOf(symbol);
    const alias = symbol.declarations?.find(ts.isTypeAliasDeclaration);

    return alias && this.classNamed(alias.type, bound);
  }

  private isClass(value: unknown): value is Class {
    return typeof value === 'function' && value.prototype !== undefined;
  }
}
