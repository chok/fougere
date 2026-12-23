import ts from '@typescript/typescript6';
import { Markers, RouteAddress, type Diagnostic } from '@fougere/core';
import { addressOf, type OperationsMap } from '@fougere/core/descriptor';
import { isTypeNode, WrittenOperation, type DeclaredOperation, type DeclaredParam } from '@fougere/core/node';
import { ANONYMOUS_SCHEMA_NAME } from '@fougere/schema';
import { Heritage } from '../source/Heritage.js';
import type { ScannedClass } from '../source/ScannedClass.js';
import type { ScanRun } from '../source/ScanRun.js';
import { UNBOUND, type Bound } from '../type/Bound.js';
import { Declared } from './Declared.js';
import { HandlerMethod } from './HandlerMethod.js';
import { Refusals } from './Refusals.js';

/** What a frond says beside its handlers, which settles what their signatures leave open. */
export interface FrondContext {
  /** The types a collector of the frond fills. */
  collected: ReadonlySet<string>;
  /** The operations whose input `frond.config.ts` states, ex: `post.publish`. */
  statedInputs: ReadonlySet<string>;
}

/** The operations of a handler: its public methods, inherited ones included, each copied from its signature. */
export class HandlerOperations {
  private static readonly HIDDEN = ts.ModifierFlags.Private | ts.ModifierFlags.Protected | ts.ModifierFlags.Static;

  constructor(
    private readonly scanned: ScannedClass,
    private readonly handler: string,
    private readonly frond: FrondContext,
    private readonly run: ScanRun,
  ) {}

  async read(): Promise<OperationsMap> {
    const operations: OperationsMap = new Map();
    for (const method of this.methods()) operations.set(method.name, await this.contractOf(method));

    return operations;
  }

  private async contractOf(method: HandlerMethod) {
    const read = await method.read();
    const isStated = this.frond.statedInputs.has(this.addressOf(method));
    this.sayUnchecked(method, read);
    this.refuseTwoFacts(method, read);
    if (!isStated) {
      this.refuseTwoViews(method, read);
      await this.refuseHidden(method, read);
    }

    const errors = this.isOwn(method) ? Refusals.in(this.scanned.program).of(method.declaration) : [];
    const operation = { ...read, params: this.withOneBody(method, read, isStated), ...(errors.length > 0 ? { errors } : {}) };
    const contract = new WrittenOperation(method.name, operation, this.frond.collected).contract();
    Declared.keep(contract, operation);

    return contract;
  }

  /** The public methods of the class, then those of each class above it that nothing below wrote. */
  private methods(): HandlerMethod[] {
    const { declaration } = this.scanned;

    return declaration ? this.methodsFrom({ declaration, bound: UNBOUND }, new Set(['constructor'])) : [];
  }

  private methodsFrom(at: { declaration: ts.ClassDeclaration; bound: Bound }, seen: Set<string>): HandlerMethod[] {
    const own = at.declaration.members.flatMap((member) => {
      if (!ts.isMethodDeclaration(member) || !ts.isIdentifier(member.name) || seen.has(member.name.text)) return [];
      seen.add(member.name.text);

      return this.isHidden(member) ? [] : [new HandlerMethod(member.name.text, member, at.bound, this.scanned)];
    });
    const base = Heritage.baseOf(at.declaration);
    if (!base) return own;
    const above = new Heritage(this.scanned).above(at);

    return [...own, ...(above ? this.methodsFrom(above, seen) : this.methodsBuilt(base, seen))];
  }

  /** The methods of a base a call builds, `extends Prefab()`, which no declaration names. */
  private methodsBuilt(base: ts.ExpressionWithTypeArguments, seen: ReadonlySet<string>): HandlerMethod[] {
    const { checker } = this.scanned;
    const built = checker.getPropertiesOfType(checker.getTypeAtLocation(base)).flatMap((property) => {
      const declaration = property.declarations?.find(ts.isMethodDeclaration);

      return declaration && !seen.has(property.name) && !this.isHidden(declaration)
        ? [new HandlerMethod(property.name, declaration, UNBOUND, this.scanned)]
        : [];
    });
    if (built.length === 0) this.sayUnread(base);

    return built;
  }

  private isHidden(method: ts.MethodDeclaration): boolean {
    return Boolean(ts.getCombinedModifierFlags(method) & HandlerOperations.HIDDEN);
  }

  /** What a base refuses is not read from here: every class overriding its method answers for it there. */
  private isOwn({ declaration }: HandlerMethod): boolean {
    return declaration.parent === this.scanned.declaration;
  }

  /** Of several parameters that could be the body, none is taken: the author says which, and each is kept as a name. */
  private withOneBody(method: HandlerMethod, { params }: DeclaredOperation, isStated: boolean): DeclaredOperation['params'] {
    const bodies = new WrittenOperation(method.name, { params }, this.frond.collected).bodies();
    if (bodies.size < 2) return params;
    if (!isStated) {
      const named = [...bodies].map(([name, schema]) => (schema.name === ANONYMOUS_SCHEMA_NAME ? name : `${name}: ${schema.name}`));
      this.record(method, 'blocking', 'input-contract-ambiguous',
        `Fougere cannot tell which parameter of ${this.nameOf(method)} is its input: ${named.join('; ')}. `
        + `Declare it in frond.config.ts: ${this.statementOf(method, 'input')}.`);
    }

    return Object.fromEntries(Object.entries(params).map(([name, declared]): [string, DeclaredParam] => {
      const body = bodies.get(name);

      return [name, body ? { raw: body.name! } : declared];
    }));
  }

  /** An object holding something JSON cannot carry reaches the handler as it was sent. */
  private sayUnchecked(method: HandlerMethod, { params }: DeclaredOperation): void {
    for (const [name, declared] of Object.entries(params)) {
      const text = Declared.textOf(Declared.typeOf(declared));
      if (!text?.includes('{')) continue;
      this.record(method, 'warning', 'input-unchecked',
        `${this.nameOf(method)} takes ${name}: ${text}, which holds itself or something JSON cannot carry, so nothing checks what it is sent. `
        + 'Leave that out of the request, or take an entity.');
    }
  }

  private refuseTwoViews(method: HandlerMethod, { output }: DeclaredOperation): void {
    const answered = Declared.eachOf(output);
    if (!this.isSeveralSchemas(answered)) return;
    this.record(method, 'blocking', 'output-contract-ambiguous',
      `Fougere cannot tell which view ${this.nameOf(method)} answers through: ${method.declaration.type?.getText() ?? Declared.textOf(answered)}. `
      + `Write one operation per type, or declare it in frond.config.ts: ${this.statementOf(method, 'output')}.`);
  }

  private refuseTwoFacts(method: HandlerMethod, { params }: DeclaredOperation): void {
    for (const [at, param] of Object.values(params).entries()) {
      const type = Declared.typeOf(param);
      if (!isTypeNode(type) || type.args.length > 0 || !Markers.find(type.of)?.listens) continue;
      this.record(method, 'blocking', 'fact-contract-ambiguous',
        `${this.nameOf(method)} listens to ${method.declaration.parameters[at]?.type?.getText() ?? type.of}, and a parameter takes one fact. `
        + 'Write one method per fact.');
    }
  }

  /** An answer whose type could not be read, holding an entity with a field no caller may see. */
  private async refuseHidden(method: HandlerMethod, { output }: DeclaredOperation): Promise<void> {
    const answered = Declared.eachOf(output);
    const text = Declared.textOf(answered);
    if (text === undefined || this.isSeveralSchemas(answered)) return;
    const hidden = await method.answered()?.hiding() ?? [];
    if (hidden.length === 0) return;
    this.record(method, 'blocking', 'answer-unmasked',
      `${this.nameOf(method)} answers ${text}, which holds ${hidden.join(', ')}, and Fougere cannot tell where: `
      + `a field ${hidden[0]} keeps from its callers would go out. Answer a plain object type, or declare it in frond.config.ts: `
      + `${this.statementOf(method, 'output')}.`);
  }

  private sayUnread(base: ts.ExpressionWithTypeArguments): void {
    this.run.record({
      severity: 'warning',
      code: 'heritage-unresolved',
      filePath: this.scanned.filePath,
      message: `Cannot read the class ${base.expression.getText()} this handler extends, so its operations are missing. `
        + 'List them in frond.config.ts under operations:.',
    });
  }

  /** Whether a type is written as a union of schemas, `Post | Comment`. */
  private isSeveralSchemas(type: unknown): boolean {
    return typeof type === 'object' && type !== null && this.scanned.types.schemasOf(type).length > 0;
  }

  private record(method: HandlerMethod, severity: Diagnostic['severity'], code: string, message: string): void {
    this.run.record({ severity, code, filePath: this.scanned.filePath, subject: this.nameOf(method), message });
  }

  /** Ex: `PostHandler.publish`. */
  private nameOf({ name }: HandlerMethod): string {
    return `${this.handler}.${name}`;
  }

  /** Ex: `post.publish`. */
  private addressOf({ name }: HandlerMethod): string {
    return new RouteAddress({ address: addressOf(this.handler), operation: name }).toString();
  }

  /** The line of `frond.config.ts` that settles it. */
  private statementOf(method: HandlerMethod, member: 'input' | 'output'): string {
    return `operations: { '${this.addressOf(method)}': { ${member} } }`;
  }
}
