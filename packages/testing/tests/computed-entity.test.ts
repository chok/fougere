/** A presenter's field answering an entity: its type in GraphQL, and what the entity keeps from its callers. */
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { testApp } from '../src/index.js';
import { answered } from './web.js';

const root = join(import.meta.dirname, 'fixtures-computed');

it('has its type in GraphQL', async () => {
  await using app = await testApp({ root });
  await app.storageFor('order')!.create({ id: 'o1', label: 'one' });

  const query =
    '{ orders { items { tags lines { id quantity } first { id } cheapest { id } best { id } } } }';
  const answer = await answered(app, 'POST', '/graphql', { body: { query } });

  expect(answer!.body).toEqual({
    data: {
      orders: {
        items: [
          {
            tags: ['one'],
            lines: [{ id: 'o1-1', quantity: 2 }],
            first: { id: 'o1-1' },
            cheapest: { id: 'o1-1' },
            best: { id: 'o1-1' },
          },
        ],
      },
    },
  });
});

it('keeps what its entity hides', async () => {
  await using app = await testApp({ root });
  await app.storageFor('order')!.create({ id: 'o1', label: 'one' });

  const answer = await answered(app, 'GET', '/api/shop/orders');

  expect((answer!.body as { items: unknown[] }).items).toEqual([
    {
      id: 'o1',
      label: 'one',
      tags: ['one'],
      size: 1,
      lines: [{ id: 'o1-1', quantity: 2 }],
      first: { id: 'o1-1', quantity: 2 },
      cheapest: { id: 'o1-1', quantity: 2 },
      best: { id: 'o1-1', quantity: 2 },
    },
  ]);
});
