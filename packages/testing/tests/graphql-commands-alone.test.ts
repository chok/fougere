/** GraphQL wants one query field: an app that serves commands alone answers all the same. */
import { expect, it } from 'vitest';
import '@fougere/adapter-graphql';
import { createMemorySource } from '@fougere/adapter-memory';
import { createApp, frond, type App } from '@fougere/core';
import { answered } from './web.js';

class DoorHandler {
  async open(): Promise<boolean> {
    return true;
  }
}

it('answers its mutations, and says nothing is read', async () => {
  await using app = (await createApp({
    fronds: [
      frond('house', {
        handlers: [
          { ctor: DoorHandler, operations: { open: { params: {}, output: 'boolean' } } },
        ],
      }),
    ],
    ...createMemorySource(),
    protocols: { graphql: {} },
  } as never)) as App;
  const ask = async (query: string) =>
    (await answered(app, 'POST', '/graphql', { body: { query } }))!.body;

  expect(await ask('mutation { open }')).toEqual({ data: { open: true } });
  expect(await ask('{ _empty }')).toEqual({ data: { _empty: null } });
});
