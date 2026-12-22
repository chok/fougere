import { collectorKeyOf } from '../prefab/collector.js';
import type { BindingPlan } from '../wire/binding.js';
import type { ErrorCode } from '../wire/ErrorCode.js';
import type { CollectorEntry } from './CollectorEntry.js';
import type { Frond } from './Frond.js';

/** The collectors the operations of a frond can be handed: its own, then those of the fronds it extends. */
export class Collectors {
  private readonly byType = new Map<string, readonly CollectorEntry[]>();

  private constructor(private readonly frond: Frond) {
    for (const { collectors } of [...frond.ancestors].reverse().concat(frond)) {
      for (const { typeName } of collectors) this.byType.set(typeName, collectors.filter((one) => one.typeName === typeName));
    }
  }

  static of(frond: Frond): Collectors {
    return new Collectors(frond);
  }

  has(typeName: string): boolean {
    return this.byType.has(typeName);
  }

  get(typeName: string): CollectorEntry | undefined {
    return this.byType.get(typeName)?.[0];
  }

  /** What the operation refuses, with what the collectors it takes refuse. */
  refusals(errors: readonly ErrorCode[] | undefined, binding: BindingPlan): ErrorCode[] | undefined {
    const collected = binding.flatMap(({ source, optional }) =>
      (source.kind === 'collector' ? this.refusalsOf(source.typeName, optional === true) : []));
    if (collected.length === 0) return errors ? [...errors] : undefined;

    return [...new Set([...(errors ?? []), ...collected])].sort();
  }

  private refusalsOf(typeName: string, optional: boolean): ErrorCode[] {
    return this.chainOf(typeName).flatMap(({ errors }) => [
      ...(optional ? [] : errors?.missing ?? []),
      ...errors?.collect ?? [],
    ]);
  }

  private chainOf(typeName: string): Pick<CollectorEntry, 'errors'>[] {
    const port = collectorKeyOf(typeName);
    const links = this.frond.providersInScope.filter((provider) => provider.implements?.includes(port) && provider.deps.includes(port));

    return [...(this.byType.get(typeName) ?? []), ...links];
  }
}
