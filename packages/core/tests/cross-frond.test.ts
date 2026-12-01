/**
 * A frond reaching another frond — the same code, in-process and split.
 *
 * The façade is the only public thing a frond has: the handler stays private in the
 * frond's scope (`_handler:…`), the façade goes to the root container under
 * `facadeKeyOf(entity)`. So `constructor(private articles: Facade<ArticleHandler>)` is the
 * sanctioned way for one frond to reach another, and the gradient's promise says it must
 * keep working when that frond moves to its own process.
 *
 * These two tests are the same call, twice. If the second fails, the promise does not
 * hold for frond→frond — only for consumer→frond.
 */
import both, { commande, stock } from './fixtures-cross-frond/fronds.js';
import { describe, it, expect } from 'vitest';
import { createContainer } from '@fougere/container';
import { createApp, createLocalRunner, createAppRunner } from '../src/index.js';
import type { Transport } from '../src/index.js';
import { Invocation } from '../src/wire/Invocation.js';


/**
 * Stands in for the wire. A real split would frame this over HTTP; what is under test
 * is the RESOLUTION — does the commande frond find a stock façade at all — so the
 * transport is the other app's own runner, called in memory.
 */
async function stockOnAnotherProcess(): Promise<Transport> {
  // Plain `const`, not `await using`: this app must OUTLIVE the function that builds
  // it — the transport returned below still calls into it. A scope-bound disposal here
  // closes the host before the first call, which is exactly what this test then reports.
  const host = await createApp({ fronds: [stock], createContainer,});

  return createLocalRunner(host);
}

describe('frond → frond, through the façade', () => {
  it('answers when both fronds live in one process', async () => {
    await using app = await createApp({ fronds: both, createContainer });

    const out = await createLocalRunner(app)({ address: 'commande', op: 'servable' }, Invocation.empty);

    expect(out).toBe(true);
  });

  it('answers the same when the stock frond moved out', async () => {
    const remote = await stockOnAnotherProcess();
    await using app = await createApp({
      fronds: [commande],
      createContainer,
      remotes: { stock: 'stub://stock' },
      remoteTransport: () => remote,
    });

    const out = await createAppRunner(app)({ address: 'commande', op: 'servable' }, Invocation.empty);

    expect(out).toBe(true);
  });

  it('tells a middleware what the operation is, in process and once moved out', async () => {
    const seen = async (app: Awaited<ReturnType<typeof createApp>>) => {
      const kinds: string[] = [];
      app.use('article', async (ctx, next) => { kinds.push(`${ctx.operation}:${ctx.kind}`); return next(); });
      await createAppRunner(app)({ address: 'commande', op: 'servable' }, Invocation.empty);

      return kinds;
    };
    await using together = await createApp({ fronds: both, createContainer });
    const remote = await stockOnAnotherProcess();
    await using split = await createApp({ fronds: [commande], createContainer, remotes: { stock: 'stub://stock' }, remoteTransport: () => remote });

    expect(await seen(together)).toEqual(['onHand:query']);
    expect(await seen(split)).toEqual(['onHand:query']);
  });

  it('says why the moved frond could not be reached, rather than only that it was not', async () => {
    await using app = await createApp({
      fronds: [commande],
      createContainer,
      remotes: { stock: 'stub://stock' },
      remoteTransport: () => async () => { throw new Error('Parse error'); },
    });

    await expect(createAppRunner(app)({ address: 'commande', op: 'servable' }, Invocation.empty))
      .rejects.toThrow("Not reachable: stock (rpc.discover: Parse error).");
  });
});
