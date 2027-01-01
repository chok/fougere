import { lowerFirst, type SchemaView } from '@fougere/schema';
import { Collectors } from '../descriptor/Collectors.js';
import type { Frond } from '../descriptor/Frond.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import {
  OperationOverrides,
  type OperationOverrideEntry,
} from '../descriptor/OperationOverrides.js';
import type { Diagnostic } from '../diagnostic.js';
import type { BindingPlan } from '../wire/binding.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { OperationsMap } from '../wire/OperationsMap.js';
import type { TypeRef } from '../wire/TypeRef.js';

/** The contracts of a handler's operations: what its source says, then what `frond.config.ts` says over it. */
export class HandlerContracts {
  private readonly overrides: Map<string, OperationOverrideEntry>;

  constructor(
    private readonly frond: Frond,
    private readonly handler: HandlerEntry,
    private readonly collectors: Collectors = new Collectors(frond),
  ) {
    this.overrides = new OperationOverrides(frond).forAddress(handler.address);
  }

  resolve(): OperationsMap {
    const contracts: OperationsMap = new Map(
      [...this.handler.operations].map(
        ([name, scanned]) => [name, this.withCollected(scanned)] as const,
      ),
    );

    for (const [name, override] of this.overrides) {
      const { input, output, binding, description } = override;
      if ([input, output, binding, description].every((stated) => stated === undefined))
        continue;
      contracts.set(name, this.overridden(contracts.get(name), override));
    }

    return contracts;
  }

  /** Bindings `frond.config.ts` gives to parameters the method no longer has. */
  driftedBindings(): Diagnostic[] {
    return [...this.overrides].flatMap(([name, { binding }]) => {
      const params = this.handler.operations.get(name)?.signature?.params;
      if (!binding || !params) return [];

      const names = params.map((param) => param.name);
      const strangers = binding
        .map((entry) => entry.name)
        .filter((entry) => !names.includes(entry));
      if (strangers.length === 0) return [];

      const subject = this.subjectOf(name);

      return [
        this.diagnostic(
          'warning',
          'stated-binding-drifted',
          subject,
          `frond.config.ts binds ${strangers.join(', ')} on ${subject}, which has no such parameter ` +
            `(it has ${names.join(', ') || 'none'}). Fix the names in frond.config.ts.`,
        ),
      ];
    });
  }

  withoutMethod(names: Iterable<string>): Diagnostic[] {
    const { ctor } = this.handler;
    const prototype = ctor.prototype as Record<string, unknown>;

    return [...names]
      .filter((name) => typeof prototype[name] !== 'function')
      .map((name) =>
        this.diagnostic(
          'blocking',
          'operation-without-method',
          this.subjectOf(name),
          `${this.subjectOf(name)} is listed as an operation, but ${ctor.name} has no method ${name}.`,
        ),
      );
  }

  private overridden(
    known: OperationContract | undefined,
    { input, output, binding, description }: OperationOverrideEntry,
  ): OperationContract {
    return {
      ...(input === undefined ? known : this.withBody(known ?? {}, input)),
      ...(output !== undefined && { output, ...this.answering(known, output) }),
      ...(binding !== undefined && {
        binding: this.mergedBinding(known?.binding, binding),
      }),
      ...(description !== undefined && { description }),
    };
  }

  /** A signature that says nothing of its answer says it once the config does. */
  private answering(
    known: OperationContract | undefined,
    { name }: SchemaView,
  ): Pick<OperationContract, 'signature'> {
    if (!known?.signature || known.signature.returnType) return {};

    return { signature: { ...known.signature, returnType: { raw: name, name } } };
  }

  /** The body `frond.config.ts` states, given to the parameter it names — the only one nothing fills, or the one of its type. */
  private withBody(contract: OperationContract, input: SchemaView): OperationContract {
    const { binding } = contract;
    const typeOf = (name: string) =>
      contract.signature?.params.find((param) => param.name === name)?.type;
    const unknownBindings = (binding ?? []).filter(
      ({ source }) => source.kind === 'unknown',
    );
    const taking =
      unknownBindings.length === 1
        ? unknownBindings[0]
        : unknownBindings.find(({ name }) => this.isTypedBy(input, typeOf(name)));
    if (!taking) return { ...contract, input };

    return {
      ...contract,
      input,
      binding: binding!.map((entry) =>
        entry === taking ? { ...entry, source: { kind: 'input' } } : entry,
      ),
    };
  }

  private isTypedBy(schema: SchemaView, type: TypeRef | undefined): boolean {
    return (
      type !== undefined &&
      [schema.name, schema.derivation?.sourceName].includes(type.name)
    );
  }

  /** A parameter the scan took for the body, or could not place, whose type a collector of the frond provides. */
  private withCollected(contract: OperationContract): OperationContract {
    const params = contract.signature?.params ?? [];
    const typeOf = (name: string) =>
      params.find((param) => param.name === name && !param.type.sent)?.type.name ?? '';
    const collected = (contract.binding ?? []).filter(
      ({ name, source }) =>
        (source.kind === 'input' || source.kind === 'unknown') &&
        this.collectors.has(lowerFirst(typeOf(name))),
    );
    if (collected.length === 0) return contract;

    const binding = contract.binding!.map((entry) =>
      collected.includes(entry)
        ? {
            ...entry,
            source: {
              kind: 'collector' as const,
              typeName: lowerFirst(typeOf(entry.name)),
            },
          }
        : entry,
    );
    const isBody =
      contract.input &&
      collected.some(({ name }) => typeOf(name) === contract.input!.name);

    return { ...contract, binding, ...(isBody && { input: undefined }) };
  }

  private mergedBinding(
    derived: BindingPlan | undefined,
    declared: BindingPlan,
  ): BindingPlan {
    if (!derived) return declared;

    const byName = new Map(declared.map((entry) => [entry.name, entry]));
    const known = new Set(derived.map((entry) => entry.name));

    return [
      ...derived.map((entry) => byName.get(entry.name) ?? entry),
      ...declared.filter((entry) => !known.has(entry.name)),
    ];
  }

  private subjectOf(name: string): string {
    return `${this.handler.ctor.name}.${name}`;
  }

  private diagnostic(
    severity: Diagnostic['severity'],
    code: string,
    subject: string,
    message: string,
  ): Diagnostic {
    return {
      severity,
      code,
      filePath: this.handler.filePath,
      frond: this.frond.name,
      subject,
      message,
    };
  }
}
