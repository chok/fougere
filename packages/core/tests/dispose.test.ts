/**
 * What `app.dispose()` actually releases.
 *
 * It used to be `container.dispose()` and nothing else, so a resource handed IN — a
 * storage connection is the one case — stayed open when the app was let go. Harmless
 * while an app was booted once per process; it is the whole question once the ring
 * turns, because then apps are discarded on purpose.
 */
import fronds from './fixtures-ports/fronds.js';
import { describe, it, expect } from 'vitest';
import type { Container } from '@fougere/container';
import { createApp } from '../src/index.js';

describe('app.dispose', () => {
  it('releases what was handed in, after the container it was handed to', async () => {
    const order: string[] = [];

    const app = await createApp({
      fronds,
      onDispose: async () => {
        order.push('handed in');
      },
    });
    app.container.register(
      'Pool',
      class {
        [Symbol.dispose]() {
          order.push('container');
        }
      },
      { lifetime: 'singleton' },
    );
    app.container.resolve('Pool');
    await app.dispose();

    expect(order).toEqual(['container', 'handed in']);
  });

  it('disposes a provider that says how — the container contract', async () => {
    let closed = false;
    const app = await createApp({ fronds });
    const scope = app.resolve<Container>('frond:billing');
    scope.register(
      'Pool',
      class {
        [Symbol.asyncDispose]() {
          closed = true;
        }
      },
      { lifetime: 'singleton' },
    );
    scope.resolve('Pool');

    await app.dispose();

    expect(closed).toBe(true);
  });

  it('still resolves through `await using`, which routes to the same release', async () => {
    let released = false;
    {
      await using app = await createApp({
        fronds,
        onDispose: () => {
          released = true;
        },
      });
      expect(app.fronds).toHaveLength(1);
    }
    expect(released).toBe(true);
  });
});
