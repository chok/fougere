import ts from '@typescript/typescript6';
import { Markers, RouteAddress, type Diagnostic } from '@fougere/core';
import {
  Key,
  type OperationContract,
  type OperationsMap,
} from '@fougere/core/descriptor';
import {
  WrittenOperation,
  WrittenType,
  type DeclaredOperation,
  type DeclaredParam,
} from '@fougere/core/node';
import { ANONYMOUS_SCHEMA_NAME } from '@fougere/schema';
import { Heritage } from '../source/Heritage.js';
import type { ScannedClass } from '../source/ScannedClass.js';
import type { ScanContext } from '../source/ScanContext.js';
import { NO_TYPE_ARGUMENTS, type TypeArguments } from '../type/TypeArguments.js';
import { OperationSource } from './OperationSource.js';
import { HandlerMethod } from './HandlerMethod.js';
import { Refusals } from './Refusals.js';

/** What a frond says beside its handlers, which settles what their signatures leave open. */
export interface FrondContext {
  /** The types a collector of the frond fills. */
  collectorTypes: ReadonlySet<string>;
  /** The operations whose input `frond.config.ts` states, ex: `post.publish`. */
  configuredInputs: ReadonlySet<string>;
}

/** The operations of a handler: its public methods, inherited ones included, each copied from its signature. */
export class HandlerOperations {
  private static readonly HIDDEN =
    ts.ModifierFlags.Private | ts.ModifierFlags.Protected | ts.ModifierFlags.Static;

  constructor(
    private readonly scanned: ScannedClass,
    private readonly handler: string,
    private readonly frond: FrondContext,
    private readonly context: ScanContext,
  ) {}

  async read(): Promise<OperationsMap> {
    const operations: OperationsMap = new Map();
    for (const method of this.methods())
      operations.set(method.name, await this.contractOf(method));

    return operations;
  }

  private async contractOf(method: HandlerMethod): Promise<OperationContract> {
    const signature = await method.read();
    const isConfigured = this.frond.configuredInputs.has(this.addressOf(method));
    this.warnUncheckedInput(method, signature);
    this.refuseTwoEvents(method, signature);
    if (!isConfigured) {
      this.refuseTwoViews(method, signature);
      await this.refuseHidden(method, signature);
    }

    const errors = this.isOwn(method)
      ? await Refusals.in(this.scanned.program).thrownBy(
          method.declaration,
          this.context.errorClasses,
        )
      : [];
    const operation = {
      ...signature,
      params: this.resolveBody(method, signature, isConfigured),
      ...(errors.length > 0 ? { errors } : {}),
    };
    const contract = new WrittenOperation(
      method.name,
      operation,
      this.frond.collectorTypes,
    ).contract();
    OperationSource.record(contract, operation);

    return contract;
  }

  /** The public methods of the class, then those of each class above it that nothing below wrote. */
  private methods(): HandlerMethod[] {
    const { declaration } = this.scanned;

    return declaration
      ? this.methodsFrom(
          { declaration, typeArguments: NO_TYPE_ARGUMENTS },
          new Set(['constructor']),
        )
      : [];
  }

  private methodsFrom(
    current: { declaration: ts.ClassDeclaration; typeArguments: TypeArguments },
    seen: Set<string>,
  ): HandlerMethod[] {
    const own = current.declaration.members.flatMap((member) => {
      if (
        !ts.isMethodDeclaration(member) ||
        !ts.isIdentifier(member.name) ||
        seen.has(member.name.text)
      )
        return [];
      seen.add(member.name.text);

      return this.isHidden(member)
        ? []
        : [
            new HandlerMethod(
              member.name.text,
              member,
              current.typeArguments,
              this.scanned,
            ),
          ];
    });
    const base = Heritage.baseOf(current.declaration);
    if (!base) return own;
    const parent = new Heritage(this.scanned).parentOf(current);

    return [
      ...own,
      ...(parent ? this.methodsFrom(parent, seen) : this.methodsOfCalledBase(base, seen)),
    ];
  }

  /** The methods of a base a call builds, `extends Prefab()`, which no declaration names. */
  private methodsOfCalledBase(
    base: ts.ExpressionWithTypeArguments,
    seen: ReadonlySet<string>,
  ): HandlerMethod[] {
    const { checker } = this.scanned;
    const methods = checker
      .getPropertiesOfType(checker.getTypeAtLocation(base))
      .flatMap((property) => {
        const declaration = property.declarations?.find(ts.isMethodDeclaration);

        return declaration && !seen.has(property.name) && !this.isHidden(declaration)
          ? [
              new HandlerMethod(
                property.name,
                declaration,
                NO_TYPE_ARGUMENTS,
                this.scanned,
              ),
            ]
          : [];
      });
    if (methods.length === 0) this.warnUnreadBase(base);

    return methods;
  }

  private isHidden(method: ts.MethodDeclaration): boolean {
    return Boolean(ts.getCombinedModifierFlags(method) & HandlerOperations.HIDDEN);
  }

  /** What a base refuses is not read from here: every class overriding its method answers for it there. */
  private isOwn({ declaration }: HandlerMethod): boolean {
    return declaration.parent === this.scanned.declaration;
  }

  /** Of several parameters that could be the body, none is taken: the author says which, and each is kept as a name. */
  private resolveBody(
    method: HandlerMethod,
    { params }: DeclaredOperation,
    isConfigured: boolean,
  ): DeclaredOperation['params'] {
    const bodies = new WrittenOperation(
      method.name,
      { params },
      this.frond.collectorTypes,
    ).bodies();
    if (bodies.size < 2) return params;
    if (!isConfigured) {
      const candidates = [...bodies].map(([name, schema]) =>
        schema.name === ANONYMOUS_SCHEMA_NAME ? name : `${name}: ${schema.name}`,
      );
      this.record(
        method,
        'blocking',
        'input-contract-ambiguous',
        `Fougere cannot tell which parameter of ${this.nameOf(method)} is its input: ${candidates.join('; ')}. ` +
          `Declare it in frond.config.ts: ${this.statementOf(method, 'input')}.`,
      );
    }

    return Object.fromEntries(
      Object.entries(params).map(([name, declared]): [string, DeclaredParam] => {
        const body = bodies.get(name);

        return [name, body ? { raw: body.name! } : declared];
      }),
    );
  }

  /** An object holding something JSON cannot carry reaches the handler as it was sent. */
  private warnUncheckedInput(method: HandlerMethod, { params }: DeclaredOperation): void {
    for (const [name, declared] of Object.entries(params)) {
      const rawType = OperationSource.rawText(OperationSource.typeOf(declared));
      if (!rawType?.includes('{')) continue;
      this.record(
        method,
        'warning',
        'input-unchecked',
        `${this.nameOf(method)} takes ${name}: ${rawType}, which holds itself or something JSON cannot carry, so nothing checks what it is sent. ` +
          'Leave that out of the request, or take an entity.',
      );
    }
  }

  private refuseTwoViews(method: HandlerMethod, { output }: DeclaredOperation): void {
    const outputType = OperationSource.itemTypeOf(output);
    if (!this.isSeveralSchemas(outputType)) return;
    this.record(
      method,
      'blocking',
      'output-contract-ambiguous',
      `Fougere cannot tell which view ${this.nameOf(method)} answers through: ${method.declaration.type?.getText() ?? OperationSource.rawText(outputType)}. ` +
        `Write one operation per type, or declare it in frond.config.ts: ${this.statementOf(method, 'output')}.`,
    );
  }

  private refuseTwoEvents(method: HandlerMethod, { params }: DeclaredOperation): void {
    for (const [current, param] of Object.values(params).entries()) {
      const type = OperationSource.typeOf(param);
      if (
        !WrittenType.isMarker(type) ||
        type.args.length > 0 ||
        !Markers.find(type.of)?.listens
      )
        continue;
      this.record(
        method,
        'blocking',
        'event-contract-ambiguous',
        `${this.nameOf(method)} listens to ${method.declaration.parameters[current]?.type?.getText() ?? type.of}, and a parameter takes one event. ` +
          'Write one method per event.',
      );
    }
  }

  /** An answer whose type could not be read, holding an entity with a field no caller may see. */
  private async refuseHidden(
    method: HandlerMethod,
    { output }: DeclaredOperation,
  ): Promise<void> {
    const outputType = OperationSource.itemTypeOf(output);
    const rawType = OperationSource.rawText(outputType);
    if (rawType === undefined || this.isSeveralSchemas(outputType)) return;
    const entities = (await method.returnType()?.entitiesWithHiddenFields()) ?? [];
    if (entities.length === 0) return;
    this.record(
      method,
      'blocking',
      'answer-unmasked',
      `${this.nameOf(method)} answers ${rawType}, which holds ${entities.join(', ')}, and Fougere cannot tell where: ` +
        `a field ${entities[0]} keeps from its callers would go out. Answer a plain object type, or declare it in frond.config.ts: ` +
        `${this.statementOf(method, 'output')}.`,
    );
  }

  private warnUnreadBase(base: ts.ExpressionWithTypeArguments): void {
    this.context.record({
      severity: 'warning',
      code: 'heritage-unresolved',
      filePath: this.scanned.filePath,
      message:
        `Cannot read the class ${base.expression.getText()} this handler extends, so its operations are missing. ` +
        'List them in frond.config.ts under operations:.',
    });
  }

  /** Whether a type is written as a union of schemas, `Post | Comment`. */
  private isSeveralSchemas(type: unknown): boolean {
    return (
      typeof type === 'object' &&
      type !== null &&
      this.scanned.types.schemasOf(type).length > 0
    );
  }

  private record(
    method: HandlerMethod,
    severity: Diagnostic['severity'],
    code: string,
    message: string,
  ): void {
    this.context.record({
      severity,
      code,
      filePath: this.scanned.filePath,
      subject: this.nameOf(method),
      message,
    });
  }

  /** Ex: `PostHandler.publish`. */
  private nameOf({ name }: HandlerMethod): string {
    return `${this.handler}.${name}`;
  }

  /** Ex: `post.publish`. */
  private addressOf({ name }: HandlerMethod): string {
    return new RouteAddress({
      address: Key.address(this.handler),
      operation: name,
    }).toString();
  }

  /** The line of `frond.config.ts` that settles it. */
  private statementOf(method: HandlerMethod, member: 'input' | 'output'): string {
    return `operations: { '${this.addressOf(method)}': { ${member} } }`;
  }
}
