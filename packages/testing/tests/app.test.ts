/**
 * What an app costs to obtain, and what it is made of.
 *
 * The engine is real SQLite — the DDL runs, the constraints exist — and nothing reaches
 * a disk. A test that wanted `createMemoryStorage` would be testing a storage that does not
 * ship.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { createLocalRunner } from '@fougere/core';
import { Invocation } from '@fougere/core/contract';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures');

describe('testApp', () => {
  it('boots the project and answers an op', async () => {
    await using app = await testApp({ root });
    const run = createLocalRunner(app);

    const created = (await run(
      { address: 'article', op: 'create' },
      {
        ...Invocation.empty,
        input: { title: 'A title', body: 'A body', status: 'draft', views: 0 },
      },
    )) as { id: string; title: string };

    expect(created.id).toBeTruthy();
    expect(created.title).toBe('A title');
  });

  it('writes to a real engine — the row is there on the next call', async () => {
    await using app = await testApp({ root });
    const run = createLocalRunner(app);

    await run(
      { address: 'article', op: 'create' },
      {
        ...Invocation.empty,
        input: { title: 'Kept', body: 'A body', status: 'draft', views: 0 },
      },
    );
    const listed = (await run({ address: 'article', op: 'list' }, Invocation.empty)) as
      | { items?: unknown[] }
      | unknown[];

    const rows = Array.isArray(listed) ? listed : (listed.items ?? []);
    expect(rows).toHaveLength(1);
  });

  it('gives each call a database of its own', async () => {
    await using first = await testApp({ root });
    await run(first);
    await using second = await testApp({ root });

    const listed = (await createLocalRunner(second)(
      { address: 'article', op: 'list' },
      Invocation.empty,
    )) as { items?: unknown[] } | unknown[];

    const rows = Array.isArray(listed) ? listed : (listed.items ?? []);
    expect(rows).toHaveLength(0);
  });

  it('boots as the app the topology describes, the frond elsewhere not running', async () => {
    await using app = await testApp({
      root: join(import.meta.dirname, 'fixtures-topology'),
      topology: true,
    });

    expect(app.remotes).toEqual({ billing: 'http://127.0.0.1:1' });
    await run(app);
  });
});

async function run(app: Awaited<ReturnType<typeof testApp>>) {
  await createLocalRunner(app)(
    { address: 'article', op: 'create' },
    {
      ...Invocation.empty,
      input: { title: 'Leaked?', body: 'A body', status: 'draft', views: 0 },
    },
  );
}
