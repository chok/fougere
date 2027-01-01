import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { createAppRunner, Invocation } from '@fougere/core';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-card');
const post = {
  type: 'object',
  properties: { id: { type: 'string' }, title: { type: 'string', minLength: 1 } },
  required: ['id', 'title'],
  'x-fougere-version': 1,
  'x-fougere-vendor': 'fougere',
};
const card = {
  fronds: [
    {
      name: 'blog',
      entities: [{ name: 'post', schema: post }],
      facades: [
        {
          name: 'post',
          ops: [
            {
              name: 'find',
              kind: 'query',
              params: [],
              cardinality: 'one',
              output: post,
              errors: [{ code: 'NOT_FOUND', kind: 'NOT_FOUND' }],
            },
            { name: 'count', kind: 'query', params: [] },
          ],
        },
      ],
      events: [],
    },
  ],
};

describe('a card written before any code', () => {
  it('answers what it describes, with no frond behind it', async () => {
    await using app = await testApp({ root, card });

    const found = (await createAppRunner(app)(
      { address: 'post', op: 'find' },
      Invocation.empty,
    )) as { id: string; title: string };

    expect(app.fronds).toEqual([]);
    expect(typeof found.id).toBe('string');
    expect(found.title.length).toBeGreaterThan(0);
  });

  it('asks the test for what it does not describe', async () => {
    await using app = await testApp({ root, card, stub: { 'post.count': 3 } });

    expect(
      await createAppRunner(app)({ address: 'post', op: 'count' }, Invocation.empty),
    ).toBe(3);
  });

  it('is judged before anything answers from it', async () => {
    const broken = {
      fronds: [
        {
          ...card.fronds[0],
          facades: [{ name: 'post', ops: [{ name: 'find', params: [] }] }],
        },
      ],
    };

    await expect(testApp({ root, card: broken })).rejects.toThrow(
      /The card handed to testApp.*ops\.'find'.*"kind"/s,
    );
  });
});
