import ts from '@typescript/typescript6';
import { eachOnce, type DeclaredError } from '@fougere/core';

/**
 * What every method of a program may refuse, walked from each `new` of an error up to whoever reaches it.
 * A method is its declaration and never its name, which two classes may share.
 */
export class Refusals {
  private static readonly byProgram = new WeakMap<ts.Program, Refusals>();

  private readonly checker: ts.TypeChecker;

  /** The errors each method or function makes itself. */
  private readonly thrown = new Map<ts.Node, Set<DeclaredError>>();

  /** Who hears what a method refuses: those calling it, and the method it overrides. */
  private readonly callers = new Map<ts.Node, Set<ts.Node>>();

  private readonly errorsByMethod = new Map<ts.Node, Set<DeclaredError>>();

  private constructor(program: ts.Program) {
    this.checker = program.getTypeChecker();
    for (const file of program.getSourceFiles()) {
      if (!file.isDeclarationFile && !file.fileName.includes('node_modules')) this.visit(file);
    }
    for (const [holder, errors] of this.thrown) this.propagate(holder, errors);
  }

  /** Those of a program, walked once however many of its classes are read. */
  static in(program: ts.Program): Refusals {
    const refusals = Refusals.byProgram.get(program) ?? new Refusals(program);
    Refusals.byProgram.set(program, refusals);

    return refusals;
  }

  /** Each error once, sorted. */
  of(method: ts.Node): DeclaredError[] {
    return eachOnce(this.errorsByMethod.get(this.declarationOf(method)) ?? []);
  }

  private visit(node: ts.Node): void {
    if (ts.isNewExpression(node)) {
      const error = this.errorIn(node);
      if (error) this.add(this.thrown, this.holderOf(node), error);
    } else if (ts.isMethodDeclaration(node)) {
      for (const base of this.overriddenBy(node)) this.add(this.callers, this.declarationOf(node), base);
    } else if (ts.isCallExpression(node)) {
      const callee = this.calleeOf(node);
      if (callee) this.add(this.callers, callee, this.holderOf(node));
    }

    ts.forEachChild(node, (child) => this.visit(child));
  }

  private add<Value>(map: Map<ts.Node, Set<Value>>, node: ts.Node | undefined, value: Value | undefined): void {
    if (node && value !== undefined) map.set(node, (map.get(node) ?? new Set<Value>()).add(value));
  }

  /** Gives the errors of a method to everyone who reaches it. */
  private propagate(holder: ts.Node, errors: ReadonlySet<DeclaredError>): void {
    const visited = new Set([holder]);
    for (const method of visited) {
      for (const error of errors) this.add(this.errorsByMethod, method, error);
      for (const caller of this.callers.get(method) ?? []) visited.add(caller);
    }
  }

  /** The method or the function a node sits in. */
  private holderOf(node: ts.Node): ts.Node | undefined {
    const holder = ts.findAncestor(node, (one) => ts.isMethodDeclaration(one) || ts.isFunctionDeclaration(one));

    return holder && this.declarationOf(holder);
  }

  /** The first declaration of a method, which stands for all of them when it is overloaded. */
  private declarationOf(method: ts.Node): ts.Node {
    const { name } = method as { name?: ts.Node };

    return (name && this.checker.getSymbolAtLocation(name)?.declarations?.[0]) ?? method;
  }

  /** What a `new` says a caller may read: a class with a family, by its code when it writes its own. */
  private errorIn(node: ts.NewExpression): DeclaredError | undefined {
    const thrown = this.checker.getTypeAtLocation(node);
    if (!['family', 'code', 'operation'].every((name) => thrown.getProperty(name))) return undefined;
    const literalOf = (name: string): string | undefined => {
      const type = this.checker.getTypeOfSymbolAtLocation(thrown.getProperty(name)!, node);

      return type.isStringLiteral() ? type.value : undefined;
    };
    const family = literalOf('family') ?? 'BAD_REQUEST';
    const code = literalOf('code') ?? family;

    return code === family ? code : { code, family };
  }

  private overriddenBy(method: ts.MethodDeclaration): ts.Node[] {
    const owner = method.parent;
    const declaration = ts.isClassDeclaration(owner) && owner.name && this.checker.getSymbolAtLocation(owner.name);
    if (!declaration) return [];

    return this.checker.getBaseTypes(this.checker.getDeclaredTypeOfSymbol(declaration) as ts.InterfaceType)
      .flatMap((base) => base.getProperty(method.name.getText())?.declarations?.[0] ?? []);
  }

  private calleeOf({ expression }: ts.CallExpression): ts.Node | undefined {
    const found = this.checker.getSymbolAtLocation(expression)
      ?? (ts.isPropertyAccessExpression(expression) ? this.checker.getSymbolAtLocation(expression.name) : undefined);
    const symbol = found && found.flags & ts.SymbolFlags.Alias ? this.checker.getAliasedSymbol(found) : found;
    const declaration = symbol?.declarations?.[0];
    const isCallable = declaration && (ts.isMethodDeclaration(declaration) || ts.isMethodSignature(declaration) || ts.isFunctionDeclaration(declaration));

    return isCallable ? declaration : undefined;
  }
}
