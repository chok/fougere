import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { createAppRunner, Invocation } from '@fougere/core';
import { down, testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-apart');
const checkout = { address: 'cart', op: 'checkout' };

describe('the topology processes: declares, started apart, the same calls made', () => {
  it('reaches the fronds it runs over HTTP', async () => {
    await using app = await testApp({ root, split: true });

    expect(app.fronds.map((frond) => frond.name)).toEqual(['cart']);
    expect(Object.keys(app.remotes).sort()).toEqual(['catalog', 'pricing']);
    expect(new Set(Object.values(app.remotes)).size).toBe(1);
    expect(Object.values(app.remotes)[0]).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it('answers what the app in one process answers', async () => {
    const answered = async (split: boolean) => {
      await using app = await testApp({ root, split });

      return await createAppRunner(app)(checkout, Invocation.empty);
    };

    expect(await answered(true)).toEqual(await answered(false));
  });
});

describe('a process that calls another process, both apart', () => {
  const chain = join(import.meta.dirname, 'fixtures-chain');

  it('reaches it where the topology placed it, as in production', async () => {
    await using app = await testApp({ root: chain, split: true });

    expect(await createAppRunner(app)(checkout, Invocation.empty)).toEqual({
      items: 0,
      cents: 0,
    });
  });

  it('breaks the call one process makes to the other', async () => {
    await using app = await testApp({
      root: chain,
      split: true,
      faults: { 'product.list': down() },
    });

    await expect(createAppRunner(app)(checkout, Invocation.empty)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });
});

describe('an operation called by its name, the app split', () => {
  it('crosses the processes the topology places', async () => {
    await using app = await testApp({
      root: join(import.meta.dirname, 'fixtures-chain'),
      split: true,
    });

    expect(await app.call('cart.checkout')).toEqual({ items: 0, cents: 0 });
  });
});
