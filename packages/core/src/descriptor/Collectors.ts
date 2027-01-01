import { OperationRefusals, type DeclaredError } from '../wire/OperationRefusals.js';
import { Key } from '../wire/Key.js';
import type { BindingPlan } from '../wire/binding.js';
import type { CollectorEntry } from './CollectorEntry.js';
import type { Frond } from './Frond.js';
import { PortChain } from './PortChain.js';

/** The collectors the operations of a frond can be handed: its own, then those of the fronds it extends. */
export class Collectors {
  private readonly byType = new Map<string, readonly CollectorEntry[]>();

  constructor(private readonly frond: Frond) {
    for (const { collectors } of [...frond.ancestors].reverse().concat(frond)) {
      for (const { typeName } of collectors)
        this.byType.set(
          typeName,
          collectors.filter((one) => one.typeName === typeName),
        );
    }
  }

  has(typeName: string): boolean {
    return this.byType.has(typeName);
  }

  get(typeName: string): CollectorEntry | undefined {
    return this.byType.get(typeName)?.[0];
  }

  /** What the operation refuses, with what the collectors it takes refuse. */
  refusals(
    errors: readonly DeclaredError[] | undefined,
    binding: BindingPlan,
  ): DeclaredError[] | undefined {
    const collected = binding.flatMap(({ source, optional }) =>
      source.kind === 'collector'
        ? this.refusalsOf(source.typeName, optional === true)
        : [],
    );
    if (collected.length === 0) return errors ? [...errors] : undefined;

    return OperationRefusals.once([...(errors ?? []), ...collected]);
  }

  private refusalsOf(typeName: string, optional: boolean): DeclaredError[] {
    return this.chainOf(typeName).flatMap(({ errors }) => [
      ...(optional ? [] : (errors?.missing ?? [])),
      ...(errors?.collect ?? []),
    ]);
  }

  private chainOf(typeName: string): Pick<CollectorEntry, 'errors'>[] {
    const wrappers = PortChain.wrappersOf(
      Key.collect(typeName),
      this.frond.providersInScope,
    );

    return [...(this.byType.get(typeName) ?? []), ...wrappers];
  }
}
