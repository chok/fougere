import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { createAppRunner, Invocation } from '@fougere/core';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-apart');
const checkout = { address: 'cart', op: 'checkout' };

describe('a process of processes: started apart, the same calls made', () => {
  it('reaches the fronds it runs over HTTP', async () => {
    await using app = await testApp({ root, process: 'shelf' });

    expect(app.fronds.map((frond) => frond.name)).toEqual(['cart']);
    expect(Object.keys(app.remotes).sort()).toEqual(['catalog', 'pricing']);
    expect(new Set(Object.values(app.remotes)).size).toBe(1);
    expect(Object.values(app.remotes)[0]).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it('answers what the app in one process answers', async () => {
    const answered = async (apart?: string) => {
      await using app = await testApp({ root, ...(apart && { process: apart }) });

      return await createAppRunner(app)(checkout, Invocation.empty);
    };

    expect(await answered('shelf')).toEqual(await answered());
  });
});
