import { ANONYMOUS_SCHEMA_NAME, upperFirst, type SchemaView } from '@fougere/schema';
import { directoryOf, type Conventions } from '../config/Conventions.js';
import type { Collectors } from '../descriptor/Collectors.js';
import type { DeclaredAnswer } from '../descriptor/DeclaredAnswer.js';
import type { FougereOperationProtocols } from '../descriptor/FougereOperationProtocols.js';
import type { Frond } from '../descriptor/Frond.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import { OperationOverrides, type OperationOverrideEntry } from '../descriptor/OperationOverrides.js';
import type { Diagnostic } from '../diagnostic.js';
import { Protocols } from '../extension/Protocol.js';
import { inferOperationKind, type OperationContract } from '../wire/OperationContract.js';
import type { Param } from '../wire/Param.js';
import { subjectKeyOf } from '../wire/SubjectKey.js';
import type { Binding } from './Binding.js';
import type { EffectiveOperation } from './EffectiveOperation.js';
import type { EffectiveParameter } from './EffectiveParameter.js';
import { EFFECTIVE_OPERATION_SEMANTICS } from './EffectiveOperationSemantics.js';

/** What resolving an operation reads besides the operation itself. */
export interface ResolutionContext {
  frond: Frond;
  handler: HandlerEntry;
  collectors: Collectors;
  /** Every entity of the app, by name — what an announced fact is judged by. */
  schemas: ReadonlyMap<string, SchemaView>;
  /** The protocols this process serves. */
  protocols: readonly string[];
  conventions: Conventions;
  diagnostics: Diagnostic[];
}

interface Output {
  schema?: SchemaView;
  closed: boolean;
}

/** One operation, from its contract to what it effectively is — or to what refuses it. */
export class OperationResolution {
  private readonly override: OperationOverrideEntry | undefined;

  /** `PostHandler.publish`, what a refusal is about. */
  private readonly subject: string;

  constructor(
    private readonly context: ResolutionContext,
    private readonly name: string,
    private readonly contract: OperationContract,
  ) {
    this.override = OperationOverrides.of(context.frond).get(context.handler.address, name);
    this.subject = `${context.handler.ctor.name}.${name}`;
  }

  resolve(): EffectiveOperation | undefined {
    const binding = this.orderedBinding();
    if (!binding || !this.isAnsweringData()) return undefined;

    const implementation = this.implementation();
    if (!implementation) return undefined;

    const parameters = binding.map((entry, position) => this.parameterOf(entry, position));
    if (!this.isBound(parameters)) return undefined;

    return this.operation(binding, parameters, implementation);
  }

  private operation(
    binding: Binding[],
    parameters: EffectiveParameter[],
    implementation: EffectiveOperation['implementation'],
  ): EffectiveOperation {
    const { frond, handler, collectors } = this.context;
    const className = handler.ctor.name.replace(/Handler$/, '');
    const fact = this.factTaken(binding);
    const input = this.contract.input ?? fact?.schema;
    const output = fact?.isLink ? { schema: fact.schema, closed: false } : this.output();
    const errors = collectors.refusals(this.contract.errors, binding);

    return {
      ...this.contract,
      ...(input ? { input } : {}),
      ...(output.schema ? { output: output.schema } : {}),
      ...(errors ? { errors } : {}),
      id: `${frond.name}/${handler.surface ?? 'default'}/${className}.${this.name}`,
      operation: `${className}.${this.name}`,
      name: this.name,
      kind: this.override?.kind ?? inferOperationKind(this.name),
      kindSource: this.override?.kind ? 'explicit' : 'convention',
      protocols: this.protocols(),
      handler: { className: handler.ctor.name, address: handler.address, filePath: handler.filePath },
      implementation,
      binding,
      parameters,
      collectors: this.collected(parameters),
      frond: frond.name,
      placement: frond.isRemote() ? 'remote' : 'local',
      ...(frond.url ? { remote: frond.url } : {}),
      reach: this.reach(),
      exposure: {
        surfaces: frond.surfacesOf(handler).map((surface) => surface ?? 'default'),
        adapters: handler.exposed === false && !handler.surface ? [] : [...this.context.protocols].sort(),
      },
      outputClosed: output.closed,
      semantics: EFFECTIVE_OPERATION_SEMANTICS,
    };
  }

  /** One binding per parameter, in the order of the signature. */
  private orderedBinding(): Binding[] | undefined {
    const params = this.contract.signature?.params ?? [];
    const { binding } = this.contract;
    if (!binding && params.length > 0) {
      return this.refuse('operation-unbound',
        `${this.subject} takes ${params.length} parameter(s), and nothing says where each comes from. Give it a binding.`);
    }
    if (!binding || params.length === 0) return binding ?? [];

    const boundTo = (param: Param) => binding.filter((entry) => entry.name === param.name);
    const invalid = params.filter((param) => boundTo(param).length !== 1).map((param) => param.name);
    const unknown = new Set(binding.map((entry) => entry.name).filter((name) => !params.some((param) => param.name === name)));
    if (invalid.length > 0 || unknown.size > 0) {
      return this.refuse('operation-binding-invalid',
        `The binding of ${this.subject} must name each parameter once. `
        + `${invalid.length ? `Missing or repeated: ${invalid.join(', ')}. ` : ''}`
        + `${unknown.size ? `Unknown: ${[...unknown].join(', ')}.` : ''}`);
    }

    return params.map((param) => boundTo(param)[0]!);
  }

  private isAnsweringData(): boolean {
    const notData = this.contract.signature?.notData;
    if (this.contract.output || !notData) return true;

    this.refuse('operation-output-not-data',
      `${this.subject}() returns ${notData}, which has methods, and an operation returns plain data.\n`
      + '  Return an entity, or the plain values you need.');

    return false;
  }

  /** The class and the method that run, which `frond.config.ts` may name elsewhere than on the handler. */
  private implementation(): EffectiveOperation['implementation'] | undefined {
    const { frond, handler } = this.context;
    const named = this.override?.handlerName;
    const [implementation, ...others] = named ? frond.handlers.filter((one) => one.ctor.name === named) : [handler];
    if (!implementation) {
      return this.refuse('operation-handler-unresolved', `${this.subject} names the handler '${named}', and no handler has that name.`);
    }
    if (others.length > 0) {
      return this.refuse('operation-handler-ambiguous',
        `${this.subject} names the handler '${named}', and ${others.length + 1} handlers have that name.`);
    }

    const method = this.override?.method ?? this.name;
    const { ctor, address, filePath, operations } = implementation;
    const isWritten = typeof (ctor.prototype as Record<string, unknown> | undefined)?.[method] === 'function';
    if (!operations.has(method) && !isWritten) {
      return this.refuse('operation-method-unresolved', `${this.subject} points to ${ctor.name}.${method}, which does not exist.`);
    }

    return { className: ctor.name, address, method, filePath };
  }

  private parameterOf(binding: Binding, position: number): EffectiveParameter {
    const param = this.contract.signature?.params[position];
    const undefinable = binding.optional || param?.optional === true || param?.type.undefined === true;

    return {
      position,
      name: param?.name ?? binding.name,
      type: param?.type.raw ?? null,
      optional: undefinable,
      nullable: param?.type.nullable === true,
      undefinable,
      binding,
    };
  }

  /** Whether every parameter gets its value from somewhere. */
  private isBound(parameters: readonly EffectiveParameter[]): boolean {
    const isAmbiguous = this.context.diagnostics.some(({ code, subject }) =>
      code === 'input-contract-ambiguous' && subject === this.subject);
    const uncollected = parameters.filter(({ binding: { source } }) => source.kind === 'collector' && !this.context.collectors.has(source.typeName));
    const unknown = isAmbiguous ? [] : parameters.filter(({ binding }) => binding.source.kind === 'unknown');

    for (const parameter of parameters) {
      if (uncollected.includes(parameter)) this.refuseUncollected(parameter);
      if (unknown.includes(parameter)) this.refuseUnknown(parameter);
    }

    return uncollected.length === 0 && unknown.length === 0;
  }

  private refuseUncollected({ name, type, binding: { source } }: EffectiveParameter): void {
    const { frond, conventions } = this.context;
    const wanted = type ?? upperFirst(source.kind === 'collector' ? source.typeName : name);

    this.refuse('collector-unavailable',
      `${this.subject} takes ${name}: ${wanted}, and no collector in the frond '${frond.name}' provides one. `
      + `Add a class extending Collect<${wanted}> in ${directoryOf(frond.name, 'services', conventions)}.`,
      `${this.subject}(${name})`);
  }

  private refuseUnknown({ name, type }: EffectiveParameter): void {
    this.refuse('parameter-binding-unknown',
      `Fougere cannot tell where ${name}: ${type ?? 'unknown'} of ${this.subject} comes from. `
      + 'Type it as an entity or a view of one, a primitive, a Fact<…>, or a type a collector of this frond provides.',
      `${this.subject}(${name})`);
  }

  /** The fact an announcement calls it with; a link (`Pipe<T>`) answers that same fact. */
  private factTaken(binding: readonly Binding[]): { schema: SchemaView; isLink: boolean } | undefined {
    for (const { source } of binding) {
      if (source.kind !== 'fact' && source.kind !== 'pipe') continue;
      const schema = this.context.schemas.get(source.factName);

      return schema && { schema, isLink: source.kind === 'pipe' };
    }

    return undefined;
  }

  private output(): Output {
    const { frond, handler } = this.context;
    const { output } = this.contract;
    if (output) return { schema: output, closed: this.isView(output) || output.name === ANONYMOUS_SCHEMA_NAME };

    const schema = handler.outputOverride ?? frond.entityKeptBy(handler) ?? frond.entity(handler.address)?.entityClass;

    return { ...(schema ? { schema } : {}), closed: false };
  }

  /** A derivation that holds no rows: what it leaves out does not leave. */
  private isView(schema: SchemaView): boolean {
    const { derivation, anchored } = schema as unknown as { derivation?: unknown; anchored?: boolean };

    return derivation !== undefined && !anchored;
  }

  private collected(parameters: readonly EffectiveParameter[]): EffectiveOperation['collectors'] {
    return parameters.flatMap(({ name, binding: { source } }) => {
      const collector = source.kind === 'collector' ? this.context.collectors.get(source.typeName) : undefined;
      if (!collector) return [];

      return [{
        parameter: name,
        typeName: collector.typeName,
        className: collector.ctor.name,
        frond: this.context.frond.name,
        filePath: collector.filePath,
      }];
    });
  }

  private reach(): EffectiveOperation['reach'] {
    const reached = this.context.frond.reachedBy(this.context.handler.deps);
    const fronds = reached
      .map((frond) => ({ frond: frond.name, placement: frond.isRemote() ? 'remote' as const : 'local' as const }))
      .sort((one, other) => (one.frond < other.frond ? -1 : 1));

    return { fronds, hops: reached.filter((frond) => frond.isRemote()).length };
  }

  /** What it says to each protocol of this process, with the answers its door links declare. */
  private protocols(): FougereOperationProtocols {
    const stated = { ...this.override } as Record<string, Record<string, unknown> | undefined>;
    for (const { door, answers } of this.linkAnswers()) {
      const responses = (stated[door]?.responses ?? []) as DeclaredAnswer[];
      stated[door] = { ...stated[door], responses: [...responses, ...answers] };
    }

    return Object.fromEntries(Object.entries(stated).filter(([key]) => Protocols.find(key))) as FougereOperationProtocols;
  }

  private linkAnswers(): { door: string; answers: DeclaredAnswer[] }[] {
    const { frond, handler } = this.context;
    const handlers = frond.handlers.filter((one) => one.address === handler.address).map((one) => one.name);

    return Protocols.entries.flatMap(([door, { port }]) => {
      if (!port) return [];
      const keys = handlers.map((name) => subjectKeyOf(port, name));

      return frond.providers
        .filter((provider) => provider.implements?.some((key) => keys.includes(key)))
        .flatMap((provider) => provider.answers?.[this.name] ?? [])
        .map((answer) => ({ door, answers: [answer] }));
    });
  }

  private refuse(code: string, message: string, subject = this.subject): undefined {
    const { frond, handler, diagnostics } = this.context;

    diagnostics.push({ severity: 'blocking', code, filePath: handler.filePath, frond: frond.name, subject, message });
  }
}
