import {
  EffectiveOperationModel,
  Protocols,
  RouteAddress,
  Topology,
  type Diagnostic,
  type EffectiveOperation,
  type ProtocolType,
} from '@fougere/core';
import { ClosestName } from '../../../src/command/ClosestName.js';
import type {
  ExplainListing,
  ExplainResult,
  ListedOperation,
} from '../../../src/explain/Explained.js';
import { ExplainedOperation } from '../../../src/explain/ExplainedOperation.js';
import { OperationName } from '../../../src/explain/OperationName.js';
import ProjectScan from '../services/ProjectScan.js';

type Project = Awaited<ReturnType<ProjectScan['at']>>;

/** Read one operation directly from the model boot and check also consume. */
export default class ExplainHandler {
  constructor(private projectScan: ProjectScan) {}

  /** What this project serves, op by op: its kind and where each protocol answers it. */
  async list(input: { root?: string }): Promise<ExplainListing> {
    const project = await this.projectScan.at(input.root);
    const { operations } = this.modelOf(project);
    const remotes = new Topology(project.config).addresses();
    const protocols = Object.keys(project.config.protocols ?? {}).flatMap((name) => {
      const protocol = Protocols.find(name);

      return protocol?.answersAt ? [[name, protocol] as const] : [];
    });

    return {
      fronds: project.fronds
        .map(({ name }) => ({
          name,
          placement: remotes[name] ? ('remote' as const) : ('local' as const),
          remote: remotes[name] ?? null,
          operations: operations.filter(({ frond }) => frond === name).length,
        }))
        .sort((one, other) => one.name.localeCompare(other.name)),
      protocols: protocols.map(([name]) => name),
      operations: operations
        .map((operation) => this.listed(operation, protocols, project))
        .sort((one, other) => one.id.localeCompare(other.id)),
    };
  }

  /** List what the project serves, or show how one operation is served. */
  async execute(input: {
    operation?: string;
    root?: string;
    json?: boolean;
  }): Promise<ExplainResult> {
    const name = new OperationName(input.operation?.trim() ?? '');
    const project = await this.projectScan.at(input.root);
    const { operations, resolutionDiagnostics } = this.modelOf(project);
    const [operation, ...others] = operations.filter((one) => name.names(one));

    if (others.length > 0) {
      const ids = [operation!, ...others].map(({ id }) => id).sort();
      throw new Error(
        `Several operations are called '${name.typed}': ${ids.join(', ')}. Use one of these names.`,
      );
    }
    const unresolved = resolutionDiagnostics.find((diagnostic) =>
      this.isAbout(diagnostic, name, operation),
    );
    if (unresolved) throw new Error(`[${unresolved.code}] ${unresolved.message}`);
    if (!operation) {
      const known = operations.map((one) => `${one.handler.address}.${one.name}`);
      throw new Error(
        `Unknown operation '${name.typed}'.${new ClosestName(known).question(name.typed) || ' `fougere explain` lists them.'}`,
      );
    }

    return new ExplainedOperation(operation, project.root).result();
  }

  private modelOf({ fronds, diagnostics, config }: Project): EffectiveOperationModel {
    return EffectiveOperationModel.fromDescriptors(fronds, {
      diagnostics,
      remotes: new Topology(config).addresses(),
      protocols: config.protocols,
    });
  }

  /** Whether a refusal is this operation's: its subject starts with the method, `PostHandler.cut(one)`. */
  private isAbout(
    { subject }: Diagnostic,
    name: OperationName,
    operation: EffectiveOperation | undefined,
  ): boolean {
    const [, handler = '', method] = /^([\w$]+)\.([\w$]+)/.exec(subject ?? '') ?? [];
    if (method !== name.operation) return false;

    return operation
      ? handler === operation.handler.className
      : handler.toLowerCase().includes(name.address.toLowerCase());
  }

  private listed(
    operation: EffectiveOperation,
    protocols: readonly (readonly [string, ProtocolType])[],
    { fronds, config }: Project,
  ): ListedOperation {
    const frond = fronds.find(({ name }) => name === operation.frond)!;
    const options = config.protocols as Record<string, unknown> | undefined;

    return {
      id: operation.id,
      frond: operation.frond,
      address: new RouteAddress({
        address: operation.handler.address,
        operation: operation.name,
      }).toString(),
      kind: operation.kind,
      answers: Object.fromEntries(
        protocols.flatMap(([name, protocol]) => {
          const place = protocol.answersAt!(operation, options?.[name], frond);

          return place ? [[name, place]] : [];
        }),
      ),
    };
  }
}
