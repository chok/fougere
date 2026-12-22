import { ANONYMOUS_SCHEMA_NAME, lowerFirst, type SchemaView } from '@fougere/schema';
import { resolveConventions } from '../config/Conventions.js';
import { bindingDrift, operationsWithoutMethod } from './bindingDrift.js';
import type { BindingPlan } from '../wire/binding.js';
import { EFFECTIVE_OPERATION_SEMANTICS } from './EffectiveOperationSemantics.js';
import { Collectors } from '../descriptor/Collectors.js';
import type { Frond } from '../descriptor/Frond.js';
import { Fronds } from '../descriptor/Fronds.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import { OperationOverrides, type OperationOverrideEntry } from '../descriptor/OperationOverrides.js';
import { protocolsOf } from './protocols.js';
import type { Diagnostic } from '../diagnostic.js';
import { verify } from './verify.js';
import { inferOperationKind, type OperationContract } from '../wire/OperationContract.js';
import type { OperationKind } from '../wire/OperationKind.js';
import type { OperationsMap } from '../wire/OperationsMap.js';
import type { EffectiveParameter } from './EffectiveParameter.js';
import type { EffectiveOperation } from './EffectiveOperation.js';
import type { EffectiveOperationsMap } from './EffectiveOperationsMap.js';
import type { EffectiveOperationOptions } from './EffectiveOperationOptions.js';
import { normalizeBinding, validateProvenance, withBody, type BoundContract } from './bindingRefusals.js';

function reachOf(frond: Frond, handler: HandlerEntry): EffectiveOperation['reach'] {
  const reached = frond.reachedBy(handler.deps);
  const fronds = reached
    .map((one) => ({ frond: one.name, placement: one.isRemote() ? 'remote' as const : 'local' as const }))
    .sort((one, other) => (one.frond < other.frond ? -1 : 1));

  return { fronds, hops: reached.filter((one) => one.isRemote()).length };
}

/** One resolved program, keeping each handler's identity from the scan. */
export class EffectiveOperationModel {
  constructor(
    readonly operations: EffectiveOperation[],
    readonly diagnostics: Diagnostic[],
    readonly resolutionDiagnostics: Diagnostic[],
    private readonly byHandler: Map<HandlerEntry, EffectiveOperationsMap>,
  ) {}

  forHandler(handler: HandlerEntry): EffectiveOperationsMap {
    return this.byHandler.get(handler) ?? new Map();
  }
}

interface Resolving {
  frond: Frond;
  handler: HandlerEntry;
  schemas: Map<string, SchemaView>;
  collectors: Collectors;
  options: EffectiveOperationOptions;
  diagnostics: Diagnostic[];
}

/** Resolve the complete operation model without starting the application. */
export function resolveEffectiveOperations(
  descriptors: readonly FrondDescriptor[],
  options: EffectiveOperationOptions = {},
): EffectiveOperationModel {
  const fronds = Fronds.list(descriptors, options.remotes);
  const operations: EffectiveOperation[] = [];
  const byHandler = new Map<HandlerEntry, EffectiveOperationsMap>();
  const scanDiagnostics = [...(options.diagnostics ?? [])];
  const schemas = new Map(
    fronds.flatMap((frond) => frond.entities.map((entity) => [entity.name, entity.entityClass] as const)),
  );

  const diagnostics = scanDiagnostics.filter((diagnostic) => diagnostic.code === 'input-contract-ambiguous');

  for (const frond of fronds) {
    const collectors = Collectors.of(frond);
    const overrides = OperationOverrides.of(frond);
    diagnostics.push(...overrides.refusals());
    for (const handler of frond.handlers) {
      const effective = new Map<string, EffectiveOperation>();
      byHandler.set(handler, effective);
      const contracts = resolveContracts(handler, overrides.at(handler.address), collectors);
      diagnostics.push(...bindingDrift(frond, handler));
      diagnostics.push(...operationsWithoutMethod(frond, handler, contracts.keys()));

      const resolving: Resolving = { frond, handler, schemas, collectors, options, diagnostics };
      for (const [name, contract] of contracts) {
        const op = resolveOperation(resolving, name, contract);
        if (!op) continue;
        effective.set(name, op);
        operations.push(op);
      }
    }
  }

  diagnostics.push(...placementRefusals(fronds));
  const resolution = uniqueDiagnostics(diagnostics);

  return new EffectiveOperationModel(
    operations,
    uniqueDiagnostics([...scanDiagnostics, ...resolution]),
    resolution,
    byHandler,
  );
}

function resolveOperation(resolving: Resolving, name: string, rawContract: OperationContract): EffectiveOperation | undefined {
  const { frond, handler, schemas, collectors, options, diagnostics } = resolving;
  const contract = normalizeBinding(rawContract, handler, frond, name, diagnostics);
  if (!contract || !answersData(resolving, name, contract)) return undefined;

  const kind = kindOf(resolving, name);

  const implementation = implementationOf(frond, handler, name, diagnostics);
  if (!implementation) return undefined;

  const parameters = parametersOf(contract);
  if (!validateProvenance(frond, handler, name, parameters, collectors, diagnostics, options.conventions ?? resolveConventions())) {
    return undefined;
  }

  const announced = contract.binding.find((binding) => binding.source.kind === 'fact' || binding.source.kind === 'pipe');
  const fact = announced?.source.kind === 'fact' || announced?.source.kind === 'pipe'
    ? schemas.get(announced.source.factName)
    : undefined;
  const input = contract.input ?? fact;
  const output = announced?.source.kind === 'pipe' && fact
    ? { schema: fact, closed: false }
    : effectiveOutput(frond, handler, contract);

  const errors = collectors.refusals(contract.errors, contract.binding);
  const className = handler.ctor.name.replace(/Handler$/, '');
  const surface = handler.surface ? `/${handler.surface}` : '/default';

  return {
    ...contract,
    ...(input ? { input } : {}),
    ...(output.schema ? { output: output.schema } : {}),
    ...(errors ? { errors } : {}),
    id: `${frond.name}${surface}/${className}.${name}`,
    operation: `${className}.${name}`,
    name,
    kind,
    kindSource: OperationOverrides.of(frond).get(handler.address, name)?.kind ? 'explicit' : 'convention',
    protocols: protocolsOf(frond, handler.address, name),
    handler: { className: handler.ctor.name, address: handler.address, filePath: handler.filePath },
    implementation,
    binding: contract.binding,
    parameters,
    collectors: collectorsTaken(parameters, collectors, frond),
    frond: frond.name,
    placement: frond.url ? 'remote' : 'local',
    ...(frond.url ? { remote: frond.url } : {}),
    reach: reachOf(frond, handler),
    exposure: {
      surfaces: frond.surfacesOf(handler).map((surface) => surface ?? 'default'),
      adapters: exposedAdapters(handler, options.protocols),
    },
    outputClosed: output.closed,
    semantics: EFFECTIVE_OPERATION_SEMANTICS,
  };
}

function answersData({ frond, handler, diagnostics }: Resolving, name: string, contract: OperationContract): boolean {
  if (contract.output || !contract.signature?.notData) return true;

  const subject = `${handler.ctor.name}.${name}`;
  diagnostics.push({
    severity: 'blocking',
    code: 'operation-output-not-data',
    filePath: handler.filePath,
    frond: frond.name,
    subject,
    message: `${subject}() returns ${contract.signature.notData}, which has methods, and an operation returns plain data.\n`
      + '  Return an entity, or the plain values you need.',
  });

  return false;
}

function kindOf({ frond, handler }: Resolving, name: string): OperationKind {
  return OperationOverrides.of(frond).get(handler.address, name)?.kind ?? inferOperationKind(name);
}

function parametersOf(contract: BoundContract): EffectiveParameter[] {
  const params = contract.signature?.params ?? [];

  return contract.binding.map((binding, position) => {
    const param = params[position];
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
  });
}

function placementRefusals(fronds: Fronds): Diagnostic[] {
  return verify({ fronds }).map((misplaced) => {
    const remoteBoundary = [misplaced.frond, misplaced.dependsOn.frond].some((frond) => fronds.isRemote(frond));

    return remoteBoundary && misplaced.code === 'cross-frond-dependency'
      ? { ...misplaced, severity: 'blocking' as const }
      : misplaced;
  });
}

function implementationOf(
  frond: Frond,
  handler: HandlerEntry,
  name: string,
  diagnostics: Diagnostic[],
): EffectiveOperation['implementation'] | undefined {
  const override = OperationOverrides.of(frond).get(handler.address, name);
  const candidates = override?.handlerName
    ? frond.handlers.filter((candidate) => candidate.ctor.name === override.handlerName)
    : [handler];
  if (candidates.length !== 1) {
    diagnostics.push({
      severity: 'blocking',
      code: candidates.length === 0 ? 'operation-handler-unresolved' : 'operation-handler-ambiguous',
      filePath: handler.filePath,
      frond: frond.name,
      subject: `${handler.ctor.name}.${name}`,
      message: `${handler.ctor.name}.${name} names the handler '${override?.handlerName}', and `
        + `${candidates.length === 0 ? 'no handler has that name' : `${candidates.length} handlers have that name`}.`,
    });

    return undefined;
  }
  const implementation = candidates[0]!;
  const method = override?.method ?? name;
  const declared = implementation.operations.has(method)
    || typeof (implementation.ctor as { prototype?: Record<string, unknown> }).prototype?.[method] === 'function';
  if (!declared) {
    diagnostics.push({
      severity: 'blocking',
      code: 'operation-method-unresolved',
      filePath: handler.filePath,
      frond: frond.name,
      subject: `${handler.ctor.name}.${name}`,
      message: `${handler.ctor.name}.${name} points to ${implementation.ctor.name}.${method}, which does not exist.`,
    });

    return undefined;
  }

  return {
    className: implementation.ctor.name,
    address: implementation.address,
    method,
    filePath: implementation.filePath,
  };
}

function effectiveOutput(
  frond: Frond,
  handler: HandlerEntry,
  contract: OperationContract,
): { schema?: SchemaView; closed: boolean } {
  if (contract.output) return { schema: contract.output, closed: isView(contract.output) || contract.output.name === ANONYMOUS_SCHEMA_NAME };
  const handlerWide = handler.outputOverride ?? frond.entityKeptBy(handler);
  if (handlerWide) return { schema: handlerWide, closed: false };

  const entity = frond.entity(handler.address);

  return { ...(entity ? { schema: entity.entityClass } : {}), closed: false };
}

function exposedAdapters(
  handler: HandlerEntry,
  protocols: Record<string, unknown> | undefined,
): string[] {
  if (handler.exposed === false && !handler.surface) return [];

  return Object.keys(protocols ?? {}).sort();
}

function collectorsTaken(
  parameters: readonly EffectiveParameter[],
  collectors: Collectors,
  frond: Frond,
): EffectiveOperation['collectors'] {
  return parameters.flatMap(({ name, binding: { source } }) => {
    const collector = source.kind === 'collector' ? collectors.get(source.typeName) : undefined;

    return collector ? [{
      parameter: name,
      typeName: collector.typeName,
      className: collector.ctor.name,
      frond: frond.name,
      filePath: collector.filePath,
    }] : [];
  });
}

function uniqueDiagnostics(diagnostics: readonly Diagnostic[]): Diagnostic[] {
  const seen = new Set<string>();

  return diagnostics.filter((diagnostic) => {
    const key = [diagnostic.code, diagnostic.filePath, diagnostic.subject, diagnostic.message].join('\0');
    if (seen.has(key)) return false;
    seen.add(key);

    return true;
  });
}

function resolveContracts(
  handler: Pick<HandlerEntry, 'ctor' | 'operations'>,
  overrides: Map<string, OperationOverrideEntry>,
  collectors: Collectors,
): OperationsMap {
  const contracts: OperationsMap = new Map();

  for (const [opName, scanned] of handler.operations) {
    contracts.set(opName, collectedInScope(scanned, collectors));
  }

  for (const [opName, override] of overrides) {
    const { input, output, binding, description } = override;
    if (input === undefined && output === undefined && binding === undefined && description === undefined) continue;
    const known = contracts.get(opName);
    contracts.set(opName, {
      ...(input === undefined ? known : withBody(known ?? {}, input)),
      ...(output !== undefined && { output }),
      ...(binding !== undefined && { binding: mergedBinding(known?.binding, binding) }),
      ...(description !== undefined && { description }),
    });
  }

  return contracts;
}

function collectedInScope(contract: OperationContract, collectors: Collectors): OperationContract {
  const params = contract.signature?.params ?? [];
  const typeOf = (name: string) => params.find((param) => param.name === name && !param.type.sent)?.type.name ?? '';
  const moved = (contract.binding ?? []).filter((entry) =>
    (entry.source.kind === 'input' || entry.source.kind === 'unknown') && collectors.has(lowerFirst(typeOf(entry.name))));
  if (moved.length === 0) return contract;

  const binding = contract.binding!.map((entry) => moved.includes(entry)
    ? { ...entry, source: { kind: 'collector' as const, typeName: lowerFirst(typeOf(entry.name)) } }
    : entry);
  const body = contract.input && moved.some((entry) => typeOf(entry.name) === contract.input!.name);

  return { ...contract, binding, ...(body && { input: undefined }) };
}

function mergedBinding(derived: BindingPlan | undefined, declared: BindingPlan): BindingPlan {
  if (!derived) return declared;
  const byName = new Map(declared.map((entry) => [entry.name, entry]));
  const named = new Set(derived.map((entry) => entry.name));

  return [...derived.map((entry) => byName.get(entry.name) ?? entry), ...declared.filter((entry) => !named.has(entry.name))];
}

function isView(schema: SchemaView): boolean {
  const { derivation, anchored } = schema as unknown as { derivation?: unknown; anchored?: boolean };

  return derivation !== undefined && !anchored;
}

