import { lowerFirst, upperFirst, type SchemaView } from '@fougere/schema';
import { directoryOf, type Conventions } from '../config/Conventions.js';
import type { BindingPlan } from '../wire/binding.js';
import type { CollectorEntry } from '../descriptor/CollectorEntry.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import { OperationOverrides } from '../descriptor/OperationOverrides.js';
import type { Diagnostic } from '../diagnostic.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { TypeRef } from '../wire/TypeRef.js';
import type { EffectiveParameter } from './EffectiveParameter.js';
import type { Binding } from './Binding.js';

/** A contract whose parameters are all bound. */
export type BoundContract = OperationContract & { binding: BindingPlan };

export function normalizeBinding(
  contract: OperationContract,
  handler: HandlerEntry,
  frond: FrondDescriptor,
  name: string,
  diagnostics: Diagnostic[],
): BoundContract | undefined {
  const params = contract.signature?.params ?? [];
  if (!contract.binding) {
    if (params.length === 0) return { ...contract, binding: [] };
    diagnostics.push({
      severity: 'blocking',
      code: 'operation-unbound',
      filePath: handler.filePath,
      frond: frond.name,
      subject: `${handler.ctor.name}.${name}`,
      message: `${handler.ctor.name}.${name} takes ${params.length} parameter(s), and nothing says where each comes from. Give it a binding.`,
    });

    return undefined;
  }
  if (params.length === 0) return { ...contract, binding: contract.binding };

  const byName = new Map<string, Binding[]>();
  for (const binding of contract.binding) {
    const sameName = byName.get(binding.name) ?? [];
    sameName.push(binding);
    byName.set(binding.name, sameName);
  }
  const expected = new Set(params.map((param) => param.name));
  const invalid = params.filter((param) => (byName.get(param.name)?.length ?? 0) !== 1);
  const extras = [...byName.keys()].filter((binding) => !expected.has(binding));
  if (invalid.length > 0 || extras.length > 0) {
    diagnostics.push({
      severity: 'blocking',
      code: 'operation-binding-invalid',
      filePath: handler.filePath,
      frond: frond.name,
      subject: `${handler.ctor.name}.${name}`,
      message: `The binding of ${handler.ctor.name}.${name} must name each parameter once. `
        + `${invalid.length ? `Missing or repeated: ${invalid.map((param) => param.name).join(', ')}. ` : ''}`
        + `${extras.length ? `Unknown: ${extras.join(', ')}.` : ''}`,
    });

    return undefined;
  }

  return {
    ...contract,
    binding: params.map((param) => byName.get(param.name)![0]!),
  };
}

export function validateProvenance(
  fronds: readonly FrondDescriptor[],
  frond: FrondDescriptor,
  handler: HandlerEntry,
  name: string,
  parameters: EffectiveParameter[],
  localCollectors: Map<string, CollectorEntry[]>,
  diagnostics: Diagnostic[],
  conventions: Conventions,
): boolean {
  let valid = true;
  const ambiguousInput = diagnostics.some((diagnostic) =>
    diagnostic.code === 'input-contract-ambiguous'
    && diagnostic.subject === `${handler.ctor.name}.${name}`);

  for (const parameter of parameters) {
    const source = parameter.binding.source;
    if (source.kind === 'collector') {
      if (!localCollectors.has(source.typeName)) {
        valid = false;
        diagnostics.push({
          severity: 'blocking',
          code: 'collector-unavailable',
          filePath: handler.filePath,
          frond: frond.name,
          subject: `${handler.ctor.name}.${name}(${parameter.name})`,
          message: `${handler.ctor.name}.${name} takes ${parameter.name}: ${parameter.type ?? upperFirst(source.typeName)}, and no collector in the frond '${frond.name}' provides one. `
            + `Add a class extending Collect<${parameter.type ?? upperFirst(source.typeName)}> in ${directoryOf(frond.name, 'services', conventions)}.`,
        });
      }
      continue;
    }
    if (source.kind !== 'unknown' || ambiguousInput) continue;
    valid = false;
    diagnostics.push({
      severity: 'blocking',
      code: 'parameter-binding-unknown',
      filePath: handler.filePath,
      frond: frond.name,
      subject: `${handler.ctor.name}.${name}(${parameter.name})`,
      message: `Fougere cannot tell where ${parameter.name}: ${parameter.type ?? 'unknown'} of ${handler.ctor.name}.${name} comes from. `
        + 'Type it as an entity or a view of one, a primitive, a Fact<…>, or a type a collector of this frond provides.',
    });
  }

  return valid;
}

/** The body `frond.config.ts` states, given to the parameter it names — the only one nothing fills, or the one of its type. */
export function withBody(contract: OperationContract, input: SchemaView): OperationContract {
  const typeOf = (name: string) => contract.signature?.params.find((param) => param.name === name)?.type;
  const unfilled = (contract.binding ?? []).filter(({ source }) => source.kind === 'unknown');
  const taking = unfilled.length === 1 ? unfilled[0] : unfilled.find(({ name }) => schemaMatches(input, typeOf(name)));

  return {
    ...contract,
    input,
    ...(taking ? { binding: contract.binding!.map((entry) => (entry === taking ? { ...entry, source: { kind: 'input' as const } } : entry)) } : {}),
  };
}

function schemaMatches(schema: SchemaView, type: TypeRef | undefined): boolean {
  return type !== undefined && [schema.name, schema.derivation?.sourceName].includes(type.name);
}
