import { ValidationFailedError } from '@fougere/error';
import {
  dotted,
  FieldValueValidator,
  json,
  type Entity,
  type Field,
} from '@fougere/schema';
import { Key } from '../../wire/Key.js';
import type { Container } from '@fougere/container';
import type { BindingSource } from '../../wire/binding.js';
import type { BindingSourceType } from '../../wire/BindingSourceType.js';
import type { CollectorResolver } from './CollectorResolver.js';

type Source = Extract<BindingSource, { kind: 'collector' }>;
type Call = Parameters<BindingSourceType<'collector'>['resolve']>[1];

class CollectorSource implements BindingSourceType<'collector'> {
  private readonly readers = new WeakMap<object, Field>();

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

  private judged(
    typeName: string,
    value: unknown,
    found: CollectorResolver,
    scope: Container | undefined,
  ): unknown {
    if (value === null || value === undefined) return value;
    const reader = this.readerOf(typeName, scope);
    if (!reader) return value;
    const parsed = new FieldValueValidator(reader).parse(value);
    if ('value' in parsed) return parsed.value;

    throw new ValidationFailedError(
      `${found.constructor.name}: ${parsed.path?.length ? `${dotted(parsed.path)}: ` : ''}${parsed.message}`,
    );
  }

  /** What rebuilds the entity a collector answers, one field per entity; none for a class that is no entity. */
  private readerOf(typeName: string, scope: Container | undefined): Field | undefined {
    const key = Key.collected(typeName);
    const collected = scope?.has(key) ? scope.resolve<Entity>(key) : undefined;
    if (typeof collected?.getFields !== 'function') return undefined;
    const reader = this.readers.get(collected) ?? json(collected);
    this.readers.set(collected, reader);

    return reader;
  }

  private static collectorOf(
    typeName: string,
    scope: Container | undefined,
  ): CollectorResolver | undefined {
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
