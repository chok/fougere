/**
 * A handler built on `Crud<Post>` serves the five methods it inherits, beside its own — and its
 * rows come from the repository its inherited constructor asks for.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import {
  createApp,
  createLocalRunner,
  Invocation,
  storageOver,
  type Values,
} from '@fougere/core';

/** Rows in a Map, as `@fougere/adapter-memory` keeps them. */
const storageFactory = storageOver(() => {
  const map = new Map<string, Values>();

  return {
    client: map,
    get: async (key: string) => map.get(key),
    has: async (key: string) => map.has(key),
    set: async (key: string, values: Values) => {
      map.set(key, values);
    },
    delete: async (key: string) => map.delete(key),
    all: async () => [...map.values()],
  };
});
import { scanProject, scannedAppOptions } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-handler-repository');

describe('a handler that extends Crud<Post>', () => {
  it('serves the five it inherits and its own', async () => {
    const { fronds } = await scanProject(root);
    const handler = fronds[0]!.handlers.find((one) => one.address === 'post')!;

    expect([...handler.operations.keys()].sort()).toEqual([
      'create',
      'delete',
      'findById',
      'list',
      'publish',
      'update',
    ]);
  }, 30_000);

  it('answers through the repository it asks for, booted from the written statement', async () => {
    await using app = await createApp({
      ...(await scannedAppOptions(root)),
      storageFactory,
    });
    const run = createLocalRunner(app);

    const draft = (await run(
      { address: 'post', op: 'create' },
      { ...Invocation.empty, input: { title: 'A post' } },
    )) as { id: string };
    const published = await run(
      { address: 'post', op: 'publish' },
      { ...Invocation.empty, params: { id: draft.id } },
    );
    const listed = await run({ address: 'post', op: 'list' }, Invocation.empty);

    expect(published).toMatchObject({ id: draft.id, status: 'published' });
    expect(listed).toMatchObject({ items: [{ id: draft.id, status: 'published' }] });
  }, 30_000);
});

describe('a handler that asks for Repository<PostCard> and extends nothing', () => {
  it('is given the rows of Post, and answers the card', async () => {
    await using app = await createApp({
      ...(await scannedAppOptions(root)),
      storageFactory,
    });
    const run = createLocalRunner(app);

    await run(
      { address: 'post', op: 'create' },
      { ...Invocation.empty, input: { title: 'A post' } },
    );
    const { items } = (await run({ address: 'card', op: 'list' }, Invocation.empty)) as {
      items: object[];
    };

    const card = { id: expect.any(String), title: 'A post' };
    expect(items).toEqual([card]);
    expect(await run({ address: 'card', op: 'findLatest' }, Invocation.empty)).toEqual(
      card,
    );
  }, 30_000);
});
