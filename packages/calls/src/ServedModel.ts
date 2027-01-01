import {
  TopologyDeclaration,
  OperationTypes,
  Protocols,
  type App,
  type EffectiveOperation,
} from '@fougere/core';
import { ANONYMOUS_SCHEMA_NAME, Lifecycle } from '@fougere/schema';

type Frond = App['fronds'][number];

export interface ServedOperation {
  /** As one calls it, `invoice.create`. */
  name: string;
  kind: EffectiveOperation['kind'];
  description?: string;
  output?: string;
  parameters: { name: string; type?: string; isOptional: boolean; from: string }[];
  /** The event that calls it, which nobody else may. */
  listensTo?: string;
  handler: string;
  file: string;
  /** Where each protocol of this process answers it, `POST /api/shop/orders`. */
  routes: string[];
}

export interface ServedFrond {
  name: string;
  /** Where it answers, absent when it runs in this process. */
  at?: string;
  operations: ServedOperation[];
}

/** What the app serves, called or not: read once, since only a start changes it. */
export class ServedModel {
  /** How many rows an answer is, as TypeScript writes it. */
  private static readonly CARDINALITY = {
    one: '',
    none: '',
    maybe: ' | undefined',
    many: '[]',
    page: '[]',
  } as const;

  constructor(private readonly app: App) {}

  fronds(): ServedFrond[] {
    const { fronds } = TopologyDeclaration.read(this.app);

    return this.app.fronds
      .filter((frond) => !frond.fromExtension)
      .map((frond) => ({
        name: frond.name,
        ...(fronds.find((one) => one.frond === frond.name)?.at !== undefined && {
          at: fronds.find((one) => one.frond === frond.name)!.at!,
        }),
        operations: frond.handlers.flatMap(({ address }) =>
          [...(this.app.operationsFor(address)?.values() ?? [])].map((operation) =>
            this.describe(frond, address, operation),
          ),
        ),
      }));
  }

  private describe(
    frond: Frond,
    address: string,
    operation: EffectiveOperation,
  ): ServedOperation {
    const types = new OperationTypes(operation);
    const event = operation.parameters
      .map(({ binding: { source } }) =>
        source.kind === 'event' ? source.eventName : undefined,
      )
      .find((name) => name !== undefined);

    return {
      name: `${address}.${operation.name}`,
      kind: operation.kind,
      description: operation.description,
      ...(types.output() !== undefined && {
        output: `${types.output()}${ServedModel.CARDINALITY[operation.cardinality ?? 'one']}`,
      }),
      parameters: operation.parameters.map(({ name, type, optional, binding }) => ({
        name,
        type:
          binding.source.kind === 'input'
            ? this.bodyOf(operation, type)
            : (type ?? undefined),
        isOptional: optional,
        from: binding.source.kind,
      })),
      ...(event !== undefined && { listensTo: event }),
      handler: `${operation.implementation.className}.${operation.implementation.method}`,
      file: operation.implementation.filePath,
      routes:
        event || operation.placement === 'remote' ? [] : this.routesOf(operation, frond),
    };
  }

  /** A body by its name, or by its fields when it was cut from an entity without being named. */
  private bodyOf({ input }: EffectiveOperation, type: string | null): string | undefined {
    if (type !== ANONYMOUS_SCHEMA_NAME || !input) return type ?? undefined;
    const fields = Object.entries(input.getFields()).map(
      ([name, field]) => `${name}${Lifecycle.admitsAbsence(field) ? '?' : ''}`,
    );

    return `{ ${fields.join(', ')} }`;
  }

  private routesOf(operation: EffectiveOperation, frond: Frond): string[] {
    return Object.entries(this.app.protocols).flatMap(
      ([name, options]) =>
        Protocols.find(name)?.answersAt?.(operation, options, frond) ?? [],
    );
  }
}
