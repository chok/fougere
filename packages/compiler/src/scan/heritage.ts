import type ts from '@typescript/typescript6';
import type { Extended } from '@fougere/core/descriptor';
import { checkedSourceOf, findDefaultClass, getTS, loadTS, projectOf } from './TypeProgram.js';
import { TypeReader, UNBOUND, type Bound } from './TypeReader.js';
import { valueNamed } from './valueNamed.js';

type Class = Extended[number];

/**
 * The highest generic class a file's class is built on, with its arguments, as values.
 * Ex: `PostHandler extends PostRepository`, itself a `Repository<Post>` → `[Repository, Post]`.
 */
export async function extendedBy(filePath: string, projectRoot?: string): Promise<Extended | undefined> {
  const typescript = await loadTS();
  const { source, checker } = checkedSourceOf(filePath, projectRoot);
  const reader = new TypeReader(projectOf(filePath, projectRoot).program, checker);
  let cls = findDefaultClass(source);
  let bound = UNBOUND;
  let highest: Extended | undefined;

  for (const climbed = new Set<ts.ClassDeclaration>(); cls && !climbed.has(cls);) {
    climbed.add(cls);
    const base = baseOf(cls);
    const symbol = base && reader.symbolOf(base.expression);
    const above = symbol?.declarations?.find(typescript.isClassDeclaration);
    if (!base || !symbol || !above) break;

    highest = await built(symbol, base.typeArguments ?? [], reader, bound) ?? highest;
    bound = reader.bind(above.typeParameters, base.typeArguments, bound);
    cls = above;
  }

  return highest;
}

/** What a class extends — `@extends {Crud<Note>}` in JavaScript, which has no type arguments. */
export function baseOf(cls: ts.ClassDeclaration): ts.ExpressionWithTypeArguments | undefined {
  const typescript = getTS();
  const tag = typescript.getJSDocAugmentsTag(cls);
  if (tag) return tag.class as ts.ExpressionWithTypeArguments;

  return cls.heritageClauses?.find((clause) => clause.token === typescript.SyntaxKind.ExtendsKeyword)?.types[0];
}

async function built(base: ts.Symbol, args: readonly ts.TypeNode[], reader: TypeReader, bound: Bound): Promise<Extended | undefined> {
  if (args.length === 0) return undefined;
  const [ctor, ...subjects] = await Promise.all([valueNamed(base), ...args.map((argument) => classNamed(argument, reader, bound))]);

  return isClass(ctor) && subjects.every(isClass) ? [ctor, ...subjects] : undefined;
}

async function classNamed(node: ts.TypeNode, reader: TypeReader, bound: Bound): Promise<unknown> {
  const typescript = getTS();
  const symbol = typescript.isTypeReferenceNode(node) ? reader.symbolOf(node.typeName) : undefined;
  if (!symbol) return undefined;
  const argument = bound.get(symbol);
  if (argument) return classNamed(argument.node, reader, argument.within);
  if (symbol.flags & typescript.SymbolFlags.Value) return valueNamed(symbol);
  const alias = symbol.declarations?.find(typescript.isTypeAliasDeclaration);

  return alias && classNamed(alias.type, reader, bound);
}

export const isClass = (value: unknown): value is Class => typeof value === 'function' && value.prototype !== undefined;
