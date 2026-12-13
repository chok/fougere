import type { Container } from '@fougere/container';
import type { BindingSourceType } from '../../wire/BindingSourceType.js';
import { collectedKeyOf, collectorKeyOf } from '../../prefab/collector.js';
import { collectedAs } from './collectedAs.js';
import type { CollectorResolver } from './CollectorResolver.js';

function collectorIn(scope: Container | undefined, typeName: string): CollectorResolver | undefined {
  try { return scope?.resolve<CollectorResolver>(collectorKeyOf(typeName)); }
  catch { return undefined; }
}

const subjectIn = (scope: Container | undefined, typeName: string): unknown =>
  (scope?.has(collectedKeyOf(typeName)) ? scope.resolve(collectedKeyOf(typeName)) : undefined);

/**
 * A parameter whose type has a collector in the frond.
 * Ex: `user: User` beside a `Collect<User>`.
 */
export const collector: BindingSourceType<'collector'> = {
  async resolve(source, { ctx, scope }) {
    const found = collectorIn(scope, source.typeName);

    return found ? collectedAs(subjectIn(scope, source.typeName), await found.collect(ctx), found) : undefined;
  },
  missing(source, { ctx, scope }) {
    collectorIn(scope, source.typeName)?.missing?.(ctx);
  },
  given(source, value, { scope }) {
    const found = collectorIn(scope, source.typeName);

    return found ? collectedAs(subjectIn(scope, source.typeName), value, found) : value;
  },
};
