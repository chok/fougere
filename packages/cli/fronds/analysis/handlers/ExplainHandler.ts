import {
  addressOf,
  Protocols,
  RouteAddress,
  EffectiveOperationModel,
  type Binding,
  type Cardinality,
  type Diagnostic,
  type EffectiveOperation,
  type OperationKind,
  type Placement,
  type FrondDescriptor,
  type ProtocolConfig,
  type ProtocolType,
  Topology,
} from '@fougere/core';
import { relative } from 'node:path';
import { ClosestName } from '../../../src/command/ClosestName.js';
import ProjectScan from '../services/ProjectScan.js';
import { ANONYMOUS_SCHEMA_NAME, type SchemaView } from '@fougere/schema';

export type ExplainedBinding = Binding['source'];

export interface ExplainedParameter {
  name: string;
  type: string | null;
  optional: boolean;
  nullable: boolean;
  undefinable: boolean;
  binding: ExplainedBinding | null;
}

export interface ExplainedCollector {
  typeName: string;
  class: string;
  file: string;
}

/** Stable, JSON-shaped projection of core's canonical EffectiveOperation. */
export interface ExplainResult {
  operation: string;
  handler: {
    class: string;
    address: string;
    method: string;
    file: string | null;
  };
  kind: OperationKind;
  description: string | null;
  input: string | null;
  output: { type: string; cardinality: Cardinality | null } | null;
  parameters: ExplainedParameter[];
  collectors: ExplainedCollector[];
  semantics: EffectiveOperation['semantics'];
  exposure: {
    surfaces: string[];
    adapters: string[];
  };
  frond: string;
  placement: Placement;
  remote: string | null;
  /** Where the work GOES, next to where it answers — and how much of it leaves the process. */
  reach: EffectiveOperation['reach'];
}

/** One operation as the listing shows it: what it is called, and where each protocol answers it. */
export interface ListedOperation {
  id: string;
  frond: string;
  address: string;
  kind: OperationKind;
  answers: Record<string, string>;
}

/** What this project serves, when no single operation was named. */
export interface ExplainListing {
  fronds: {
    name: string;
    placement: Placement;
    remote: string | null;
    operations: number;
  }[];
  protocols: string[];
  operations: ListedOperation[];
}

interface Selector {
  frond?: string;
  surface?: string;
  address: string;
  op: string;
}

/** Read one operation directly from the model boot and check also consume. */
export default class ExplainHandler {
  constructor(private projectScan: ProjectScan) {}

  /** What this project serves, op by op: its kind and where each protocol answers it. */
  async list(input: { root?: string }): Promise<ExplainListing> {
    const { scan, model } = await this.modelOf(input.root);
    const remotes = Topology.of(scan.config).addresses();
    const answering = Object.keys(scan.config.protocols ?? {})
      .map((name) => [name, Protocols.find(name)] as const)
      .filter((entry): entry is readonly [string, NonNullable<typeof entry[1]>] => entry[1]?.answersAt !== undefined);
    const counted = new Map<string, number>();
    for (const operation of model.operations) {
      const frond = operation.frond;
      counted.set(frond, (counted.get(frond) ?? 0) + 1);
    }

    return {
      fronds: scan.fronds.map((frond) => ({
        name: frond.name,
        placement: remotes[frond.name] ? 'remote' as const : 'local' as const,
        remote: remotes[frond.name] ?? null,
        operations: counted.get(frond.name) ?? 0,
      })).sort((a, b) => a.name.localeCompare(b.name)),
      protocols: answering.map(([name]) => name),
      operations: model.operations
        .map((operation) => listed(operation, answering, scan))
        .sort((a, b) => a.id.localeCompare(b.id)),
    };
  }

  private async modelOf(root?: string) {
    const scan = await this.projectScan.at(root);

    return {
      scan,
      model: EffectiveOperationModel.of(scan.fronds, {
        diagnostics: scan.diagnostics,
        remotes: Topology.of(scan.config).addresses(),
        protocols: scan.config.protocols,
      }),
    };
  }

  /** List what the project serves, or show how one operation is served. */
  async execute(input: { operation?: string; root?: string; json?: boolean }): Promise<ExplainResult> {
    const requested = input.operation?.trim();
    if (!requested) throw new Error('Usage: fougere explain <Operation> [--json] [--root <directory>]');

    const selector = parseSelector(requested);
    const { scan, model } = await this.modelOf(input.root);
    const candidates = model.operations.filter((operation) => matches(operation, selector));

    if (candidates.length === 0) {
      const failed = model.resolutionDiagnostics.find((diagnostic) =>
        methodOf(diagnostic)?.endsWith(`.${selector.op}`)
        && diagnostic.subject!.toLowerCase().includes(selector.address.toLowerCase()));
      if (failed) throw new Error(`[${failed.code}] ${failed.message}`);

      const available = model.operations.map(({ handler, name }) => `${handler.address}.${name}`);
      throw new Error(
        `Unknown operation '${requested}'.${new ClosestName(available).question(requested) || ' `fougere explain` lists them.'}`,
      );
    }

    if (candidates.length > 1) {
      throw new Error(
        `Ambiguous operation '${requested}'. Matches: `
        + `${candidates.map((operation) => operation.id).sort().join(', ')}. `
        + 'Use one of these qualified names.',
      );
    }

    const selected = candidates[0]!;
    const invalid = model.resolutionDiagnostics.find((diagnostic) =>
      methodOf(diagnostic) === `${selected.handler.className}.${selected.name}`);
    if (invalid) throw new Error(`[${invalid.code}] ${invalid.message}`);

    return project(selected, scan.root);
  }
}

/** Ex: `PostHandler.cut` for a diagnostic about `PostHandler.cut(one)`. */
function methodOf({ subject }: Diagnostic): string | undefined {
  return subject && /^[\w$]+\.[\w$]+/.exec(subject)?.[0];
}

function listed(
  operation: EffectiveOperation,
  answering: readonly (readonly [string, ProtocolType])[],
  scan: { fronds: FrondDescriptor[]; config: { protocols?: ProtocolConfig } },
): ListedOperation {
  const frond = scan.fronds.find((one) => one.name === operation.frond)!;
  const options = scan.config.protocols as Record<string, unknown> | undefined;
  const answers = Object.fromEntries(answering.flatMap(([name, protocol]) => {
    const place = protocol.answersAt!(operation, options?.[name], frond);

    return place ? [[name, place]] : [];
  }));

  return {
    id: operation.id,
    frond: operation.frond,
    address: new RouteAddress({ address: operation.handler.address, operation: operation.name }).toString(),
    kind: operation.kind,
    answers,
  };
}

function project(operation: EffectiveOperation, root: string): ExplainResult {
  return {
    operation: operation.operation,
    handler: {
      class: operation.implementation.className,
      address: operation.handler.address,
      method: operation.implementation.method,
      file: operation.implementation.filePath
        ? relative(root, operation.implementation.filePath)
        : null,
    },
    kind: operation.kind,
    description: operation.description ?? null,
    input: inputTypeOf(operation),
    output: outputOf(operation),
    parameters: operation.parameters.map((parameter) => ({
      name: parameter.name,
      type: parameter.type,
      optional: parameter.optional,
      nullable: parameter.nullable,
      undefinable: parameter.undefinable,
      binding: bindingOf(parameter.binding),
    })),
    collectors: operation.collectors.map((collector) => ({
      typeName: collector.typeName,
      class: collector.className,
      file: relative(root, collector.filePath),
    })),
    semantics: operation.semantics,
    exposure: operation.exposure,
    frond: operation.frond,
    placement: operation.placement,
    remote: operation.remote ?? null,
    reach: operation.reach,
  };
}

function parseSelector(value: string): Selector {
  const dot = value.lastIndexOf('.');
  if (dot <= 0 || dot === value.length - 1) {
    throw new Error(`Invalid operation '${value}'. Expected '<Handler>.<method>', for example 'Post.publish'.`);
  }

  const path = value.slice(0, dot).split('/').filter(Boolean);
  if (path.length === 0 || path.length > 3) {
    throw new Error(`Invalid operation '${value}'. Expected 'Post.publish', 'blog/Post.publish', or 'blog/public/Post.publish'.`);
  }

  const qualifiers = path.slice(0, -1);

  return {
    ...(qualifiers[0] ? { frond: qualifiers[0] } : {}),
    ...(qualifiers[1] ? { surface: qualifiers[1] } : {}),
    address: addressOf(path.at(-1)!),
    op: value.slice(dot + 1),
  };
}

function matches(operation: EffectiveOperation, selector: Selector): boolean {
  return operation.handler.address.toLowerCase() === selector.address.toLowerCase()
    && operation.name === selector.op
    && (!selector.frond || operation.frond === selector.frond)
    && (!selector.surface || operation.exposure.surfaces.includes(selector.surface));
}

function inputTypeOf(operation: EffectiveOperation): string | null {
  const body = operation.parameters.find((parameter) => parameter.binding.source.kind === 'input');

  return body?.type ?? schemaName(operation.input) ?? null;
}

function outputOf(operation: EffectiveOperation): ExplainResult['output'] {
  const type = schemaName(operation.output) ?? parsedOutput(operation.signature?.returnType?.raw);

  return type ? { type, cardinality: operation.cardinality ?? null } : null;
}

function schemaName(schema: SchemaView | undefined): string | undefined {
  if (!schema) return undefined;
  if (schema.name && schema.name !== ANONYMOUS_SCHEMA_NAME) return schema.name;

  return schema.derivation?.sourceName;
}

function parsedOutput(raw: string | undefined): string | undefined {
  if (!raw) return undefined;

  return raw.startsWith('Promise<') && raw.endsWith('>') ? raw.slice(8, -1) : raw;
}

function bindingOf(binding: Binding): ExplainedBinding {
  return { ...binding.source };
}
