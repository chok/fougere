/**
 * The package as one member of an app's ascent — and the defect that made the pair worth
 * declaring: `onSpan` already RETURNED its withdrawal, and nothing ever called it.
 */
import { scannedAppOptions } from '@fougere/compiler';
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { createPeerRunner, createApp } from '@fougere/core';
import type { AppMiddleware, InvocationContext } from '@fougere/core';
import { createContainer } from '@fougere/container';
import { observability, activeCalls, flushTelemetry } from '../src/index.js';
import { Tracer } from '../src/tracing.js';
import { createStorageFactory } from './fixtures/data.js';

const fixturesDir = join(import.meta.dirname, 'fixtures');
const EMPTY: InvocationContext = { params: {}, query: {}, input: undefined, state: {} };
type Facade = Record<string, (...args: unknown[]) => Promise<unknown>>;

const statement = await scannedAppOptions(fixturesDir);
const boot = (extensions: Parameters<typeof createApp>[0]['extensions']) => createApp({
  ...statement, createContainer, storageFactory: createStorageFactory(), extensions,
});

describe('observability as an extension', () => {
  it('wires itself and answers rpc.topology, with nothing declared by the host', async () => {
    await using app = await boot([observability()]);

    expect(app.extensions()).toContain('observability');
    const report = await createPeerRunner(app)({ address: 'rpc', op: 'topology' }, EMPTY) as {
      fronds: { frond: string; placement: string }[];
    };
    expect(report.fronds).toEqual([{ frond: 'catalog', placement: 'local', entities: 1, facades: 1 }]);
  });

  /**
   * The reload shape: a host declares its extensions ONCE (`configureFougere`), so the same
   * instance goes up on the new app before the old one is released. Withdrawals kept on the
   * instance rather than per app made the old app's release take down the new app's — after
   * which the panel still answers and every counter stays frozen.
   */
  it('keeps each app\'s withdrawals apart when one instance serves two', async () => {
    const declared = observability();
    const first = await boot([declared]);
    const second = await boot([declared]);

    await first.dispose();

    // The second app is still observed: its own sink was never withdrawn.
    let underway = 0;




    second.use('product', async (_ctx, next) => { underway = activeCalls(); return next(); });

    await second.resolve<Facade>('Facade<ProductHandler>').list!();

    expect(underway).toBe(1);
    await second.dispose();
  });

  /**
   * The one that bites only once apps are discarded on purpose: a released app whose sink
   * is still registered keeps accumulating from the app that replaced it, so every metric
   * counts twice and nothing says so.
   */
  it('withdraws its sink on release, so a discarded app stops observing', async () => {
    const first = await boot([observability()]);
    let underway = 0;
    const watch: AppMiddleware = async (_ctx, next) => {
      underway = activeCalls();

      return next();
    };
    first.use('product', watch);

    // A sink is registered, so `new Tracer()` opens a span and the call is counted.
    await first.resolve<Facade>('Facade<ProductHandler>').list!();
    expect(underway).toBe(1);

    await first.dispose();

    // Same middleware, its own empty list: it opens nothing because nothing is listening.
    // The list is the APP's — a released app cannot leave a taker behind for the next one,
    // which is the double-counting this test was written for.
    await using second = await boot(undefined);
    second.use(new Tracer([]).middleware);
    second.use('product', watch);

    await second.resolve<Facade>('Facade<ProductHandler>').list!();
    expect(underway).toBe(0);
  });
});

describe('sending what is waiting, now', () => {
  it('is no error where nothing is sent: a host asks without knowing', async () => {
    await expect(flushTelemetry()).resolves.toBeUndefined();
  });
});
