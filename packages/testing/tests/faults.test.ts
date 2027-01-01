import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { createAppRunner, Invocation } from '@fougere/core';
import { down, flaky, refused, slow, testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-apart');
const checkout = { address: 'cart', op: 'checkout' };
const run = async (app: Awaited<ReturnType<typeof testApp>>) =>
  createAppRunner(app)(checkout, Invocation.empty);

describe('what breaks on the way to another process', () => {
  it('a process that does not answer reaches the caller as SERVICE_UNAVAILABLE', async () => {
    await using app = await testApp({
      root,
      split: true,
      faults: { 'price.total': down() },
    });

    await expect(run(app)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
      operation: 'total',
    });
  });

  it('a refusal comes back as it was sent', async () => {
    await using app = await testApp({
      root,
      split: true,
      faults: { 'product.list': refused('FORBIDDEN') },
    });

    await expect(run(app)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('a process that fails, then answers, answers', async () => {
    await using app = await testApp({
      root,
      split: true,
      faults: { 'price.total': flaky(1) },
    });

    await expect(run(app)).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    await expect(run(app)).resolves.toEqual({ items: 0, cents: 0 });
  });

  it('a slow process answers late', async () => {
    await using app = await testApp({
      root,
      split: true,
      faults: { 'price.total': slow(50) },
    });
    const started = performance.now();

    await expect(run(app)).resolves.toEqual({ items: 0, cents: 0 });
    expect(performance.now() - started).toBeGreaterThanOrEqual(50);
  });

  it('breaks a neighbour answered from its card the same way', async () => {
    await using app = await testApp({
      root,
      fronds: ['cart'],
      stub: { 'price.total': 1 },
      faults: { 'product.list': down() },
    });

    await expect(run(app)).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
  });
});
