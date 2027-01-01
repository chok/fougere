import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { createLocalRunner, Invocation } from '@fougere/core';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-neighbour');
const checkout = { address: 'cart', op: 'checkout' };

describe('a frond tested alone, its neighbours answered from their card', () => {
  it('boots without them', async () => {
    await using app = await testApp({
      root,
      fronds: ['cart'],
      stub: { 'price.total': 4242 },
    });

    expect(app.fronds.map((frond) => frond.name)).toEqual(['cart']);
  });

  it('answers what the test fixed, and samples what the card describes', async () => {
    await using app = await testApp({
      root,
      fronds: ['cart'],
      stub: { 'price.total': 4242 },
    });

    const answer = await createLocalRunner(app)(checkout, Invocation.empty);

    expect(answer).toEqual({ items: 3, cents: 4242 });
  });

  it('names the operation whose answer the card does not describe', async () => {
    await using app = await testApp({ root, fronds: ['cart'] });

    await expect(createLocalRunner(app)(checkout, Invocation.empty)).rejects.toThrow(
      /'price\.total' answers a value its card does not describe/,
    );
  });

  it('takes several answers in one list', async () => {
    await using app = await testApp({
      root,
      fronds: ['cart'],
      stub: [{ 'price.total': 1 }, { 'product.list': [] }],
    });

    expect(await createLocalRunner(app)(checkout, Invocation.empty)).toEqual({
      items: 0,
      cents: 1,
    });
  });
});
