/** An entity with no `primary()` has rows all the same: they are read and written, and none of them is named. */
import { describe, expect, it } from 'vitest';
import { UnnamedRowError } from '@fougere/core/contract';
import { entity, number, text, unique } from '@fougere/schema';
import { createMemoryStorage } from '../src/index.js';

class Visit extends entity({ page: text(), rank: number() }) {}
class Coupon extends entity({ code: unique(text()) }) {}

describe('rows nothing names', () => {
  it('are kept side by side, two alike included, in the order they came', async () => {
    const visits = createMemoryStorage(Visit as never, 'visit');
    await visits.create({ page: '/a', rank: 1 });
    await visits.createAll([
      { page: '/a', rank: 1 },
      { page: '/b', rank: 2 },
    ]);
    const page = await visits.list({ limit: 2, count: true });

    expect([...page]).toEqual([
      { page: '/a', rank: 1 },
      { page: '/a', rank: 1 },
    ]);
    expect([page.total, page.hasMore, page.endCursor]).toEqual([3, true, undefined]);
    expect(await visits.findBy({ page: '/b' })).toEqual({ page: '/b', rank: 2 });
  });

  it('are never read, changed or deleted by a key', async () => {
    const visits = createMemoryStorage(Visit as never, 'visit');
    await visits.create({ page: '/a', rank: 1 });

    for (const gesture of [
      () => visits.findById('x'),
      () => visits.findByKeys(['x']),
      () => visits.update('x', { rank: 2 }),
      () => visits.updateByKeys(['x'], (row) => row),
      () => visits.delete('x'),
      () => visits.upsert({ page: '/a' }),
      () => visits.upsertAll([{ page: '/a' }]),
      () => visits.list({ after: 'x' }),
    ])
      await expect(gesture()).rejects.toThrow(UnnamedRowError);
    expect(await visits.list()).toHaveLength(1);
  });

  it('keep a unique field unique', async () => {
    const coupons = createMemoryStorage(Coupon as never, 'coupon');
    await coupons.create({ code: 'A' });

    await expect(coupons.create({ code: 'A' })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    await expect(coupons.createAll([{ code: 'B' }, { code: 'B' }])).rejects.toMatchObject(
      { code: 'CONFLICT' },
    );
  });
});
