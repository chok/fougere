/** What a frond the test does not mount answers, by how many rows its card says. */
import { describe, expect, it } from 'vitest';
import type { IdentityCard } from '@fougere/core';
import { Card, entity, number, primary } from '@fougere/schema';
import { Neighbours } from '../src/app/Neighbours.js';

class Price extends entity({ id: primary(), cents: number() }) {}

const output = Card.fromSchema(Price, 'price').descriptor;
const op = (name: string, cardinality: 'none' | 'one' | 'many' | 'page') => ({
  name,
  kind: 'query' as const,
  params: [],
  cardinality,
  output,
});
const card = {
  fronds: [
    {
      name: 'price',
      entities: [],
      events: [],
      facades: [
        {
          name: 'price',
          ops: [
            op('find', 'one'),
            op('all', 'many'),
            op('list', 'page'),
            op('touch', 'none'),
          ],
        },
      ],
    },
  ],
} as unknown as IdentityCard;
const neighbours = new Neighbours([], ['price'], async () => card, {});
const ask = (name: string) =>
  neighbours.transport(neighbours.remotes.price!)(
    { address: 'price', op: name },
    { params: {}, query: {}, input: undefined, state: {} },
  );

describe('a neighbour', () => {
  it('answers a row, a list or a page, as its card says', async () => {
    const row = { id: expect.any(String), cents: expect.any(Number) };

    expect(await ask('find')).toEqual(row);
    expect(await ask('all')).toEqual([row, row, row]);
    expect(await ask('list')).toEqual({ items: [row, row, row], hasMore: false });
  });

  it('asks for what is no row, rather than making one up', async () => {
    await expect(ask('touch')).rejects.toThrow(
      "Give it: testApp({ stub: { 'price.touch': … } }), null if it answers nothing.",
    );
  });
});
