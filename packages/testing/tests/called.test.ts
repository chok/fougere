import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-neighbour');

describe('what an operation called', () => {
  it('is read off the calls it made, in order, when every frond answers here', async () => {
    await using app = await testApp({ root });

    await app.call('cart.checkout');

    expect(app.called('cart.checkout')).toEqual(['product.list', 'price.total']);
    expect(app.called('product.list')).toEqual([]);
  });

  it('is the same when the ones it calls answer from their card', async () => {
    await using app = await testApp({
      root,
      fronds: ['cart'],
      stub: [{ 'price.total': 1 }, { 'product.list': [] }],
    });

    await app.call('cart.checkout');

    expect(app.called('cart.checkout')).toEqual(['product.list', 'price.total']);
  });

  it('counts a call that was refused', async () => {
    await using app = await testApp({
      root,
      fronds: ['cart'],
      stub: { 'product.list': [] },
    });

    await expect(app.call('cart.checkout')).rejects.toThrow();

    expect(app.called('cart.checkout')).toEqual(['product.list', 'price.total']);
  });
});
