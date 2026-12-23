import type ts from '@typescript/typescript6';
import { eachOnce, type DeclaredError } from '@fougere/core';
import { getTS } from './TypeProgram.js';

/**
 * What every method of a program may refuse, walked from each `new` of an error up to whoever reaches it.
 * A method is its declaration and never its name, which two classes may share.
 */
export class Refusals {
  private static readonly byProgram = new WeakMap<ts.Program, Refusals>();

  private readonly typescript = getTS();

  private readonly checker: ts.TypeChecker;

  /** The errors each method or function makes itself. */
  private readonly made = new Map<ts.Node, Set<DeclaredError>>();

  /** Who hears what a method refuses: those calling it, and the method it overrides. */
  private readonly hearing = new Map<ts.Node, Set<ts.Node>>();

  private readonly reached = new Map<ts.Node, Set<DeclaredError>>();

  private constructor(program: ts.Program) {
    this.checker = program.getTypeChecker();
    for (const file of program.getSourceFiles()) {
      if (!file.isDeclarationFile && !file.fileName.includes('node_modules')) this.visit(file);
    }
    for (const [holder, errors] of this.made) this.carry(holder, errors);
  }

  /** Those of a program, walked once however many of its classes are read. */
  static in(program: ts.Program): Refusals {
    const known = Refusals.byProgram.get(program) ?? new Refusals(program);
    Refusals.byProgram.set(program, known);

    return known;
  }

  /** Each error once, sorted. */
  of(method: ts.Node): DeclaredError[] {
    return eachOnce(this.reached.get(this.declarationOf(method)) ?? []);
  }

  private visit(node: ts.Node): void {
    const { typescript } = this;
    if (typescript.isNewExpression(node)) {
      const error = this.errorIn(node);
      if (error) this.note(this.made, this.holderOf(node), error);
    } else if (typescript.isMethodDeclaration(node)) {
      for (const base of this.overriddenBy(node)) this.note(this.hearing, this.declarationOf(node), base);
    } else if (typescript.isCallExpression(node)) {
      const callee = this.calleeOf(node);
      if (callee) this.note(this.hearing, callee, this.holderOf(node));
    }

    typescript.forEachChild(node, (child) => this.visit(child));
  }

  private note<Value>(held: Map<ts.Node, Set<Value>>, node: ts.Node | undefined, value: Value | undefined): void {
    if (node && value !== undefined) held.set(node, (held.get(node) ?? new Set<Value>()).add(value));
  }

  /** Gives the errors of a method to everyone who reaches it. */
  private carry(holder: ts.Node, errors: ReadonlySet<DeclaredError>): void {
    const walked = new Set([holder]);
    for (const at of walked) {
      for (const error of errors) this.note(this.reached, at, error);
      for (const caller of this.hearing.get(at) ?? []) walked.add(caller);
    }
  }

  /** The method or the function a node sits in. */
  private holderOf(node: ts.Node): ts.Node | undefined {
    const { typescript } = this;
    const holder = typescript.findAncestor(node, (one) => typescript.isMethodDeclaration(one) || typescript.isFunctionDeclaration(one));

    return holder && this.declarationOf(holder);
  }

  /** The first declaration of a method, which stands for all of them when it is overloaded. */
  private declarationOf(method: ts.Node): ts.Node {
    const { name } = method as { name?: ts.Node };

    return (name && this.checker.getSymbolAtLocation(name)?.declarations?.[0]) ?? method;
  }

  /** What a `new` says a caller may read: a class with a family, by its code when it writes its own. */
  private errorIn(node: ts.NewExpression): DeclaredError | undefined {
    const made = this.checker.getTypeAtLocation(node);
    if (!['family', 'code', 'operation'].every((name) => made.getProperty(name))) return undefined;
    const written = (name: string): string | undefined => {
      const type = this.checker.getTypeOfSymbolAtLocation(made.getProperty(name)!, node);

      return type.isStringLiteral() ? type.value : undefined;
    };
    const family = written('family') ?? 'BAD_REQUEST';
    const code = written('code') ?? family;

    return code === family ? code : { code, family };
  }

  private overriddenBy(method: ts.MethodDeclaration): ts.Node[] {
    const owner = method.parent;
    const declared = this.typescript.isClassDeclaration(owner) && owner.name && this.checker.getSymbolAtLocation(owner.name);
    if (!declared) return [];

    return this.checker.getBaseTypes(this.checker.getDeclaredTypeOfSymbol(declared) as ts.InterfaceType)
      .flatMap((base) => base.getProperty(method.name.getText())?.declarations?.[0] ?? []);
  }

  private calleeOf({ expression }: ts.CallExpression): ts.Node | undefined {
    const { typescript } = this;
    const found = this.checker.getSymbolAtLocation(expression)
      ?? (typescript.isPropertyAccessExpression(expression) ? this.checker.getSymbolAtLocation(expression.name) : undefined);
    const symbol = found && found.flags & typescript.SymbolFlags.Alias ? this.checker.getAliasedSymbol(found) : found;
    const declared = symbol?.declarations?.[0];
    const isCallable = declared && (typescript.isMethodDeclaration(declared) || typescript.isMethodSignature(declared) || typescript.isFunctionDeclaration(declared));

    return isCallable ? declared : undefined;
  }
}
