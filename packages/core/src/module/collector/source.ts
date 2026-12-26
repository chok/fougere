import { Key } from '../../wire/Key.js';
import type { Container } from '@fougere/container';
import type { BindingSource } from '../../wire/binding.js';
import type { BindingSourceType } from '../../wire/BindingSourceType.js';
import { collectedAs } from './collectedAs.js';
import type { CollectorResolver } from './CollectorResolver.js';

type Source = Extract<BindingSource, { kind: 'collector' }>;
type Call = Parameters<BindingSourceType<'collector'>['resolve']>[1];

class CollectorSource implements BindingSourceType<'collector'> {
  async resolve({ typeName }: Source, { ctx, scope }: Call): Promise<unknown> {
    const found = CollectorSource.collectorOf(typeName, scope);

    return found && this.judged(typeName, await found.collect(ctx), found, scope);
  }

  missing({ typeName }: Source, { ctx, scope }: Call): void {
    CollectorSource.collectorOf(typeName, scope)?.missing?.(ctx);
  }

  given({ typeName }: Source, value: unknown, { scope }: Call): unknown {
    const found = CollectorSource.collectorOf(typeName, scope);

    return found ? this.judged(typeName, value, found, scope) : value;
  }

  private judged(typeName: string, value: unknown, found: CollectorResolver, scope: Container | undefined): unknown {
    const key = Key.collected(typeName);

    return collectedAs(scope?.has(key) ? scope.resolve(key) : undefined, value, found);
  }

  private static collectorOf(typeName: string, scope: Container | undefined): CollectorResolver | undefined {
    try {
      return scope?.resolve<CollectorResolver>(Key.collect(typeName));
    } catch {
      return undefined;
    }
  }
}

/**
 * A parameter whose type has a collector in the frond.
 * Ex: `user: User` beside a `Collect<User>`.
 */
export const collector: BindingSourceType<'collector'> = new CollectorSource();
