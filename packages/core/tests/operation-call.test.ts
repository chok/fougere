/** What stands in front of an address sees and changes a call the same way, whether this process answers it or another one. */
import { describe, expect, it } from 'vitest';
import {
  createApp,
  createPeerRunner,
  frond,
  Invocation,
  NotFoundError,
  type App,
  type AppMiddleware,
} from '../src/index.js';

class EchoHandler {
  async say(word: string): Promise<string> {
    if (word === 'nothing') throw new NotFoundError('nothing to say');

    return word;
  }
}
const echo = () =>
  frond('voice', {
    handlers: [
      {
        ctor: EchoHandler,
        operations: { say: { params: { word: 'string' }, output: 'string' } },
      },
    ],
  } as never);

const here = () => createApp({ fronds: [echo()] });

async function elsewhere(): Promise<App> {
  const wire = createPeerRunner(await createApp({ fronds: [echo()] }));

  return createApp({
    fronds: [echo()],
    remotes: { voice: 'mem://voice' },
    remoteTransport: () => wire,
  });
}

const say = (app: App, word: string) =>
  app.facadeFor('echo')!.say!({
    ...Invocation.empty,
    params: { word },
  }) as Promise<unknown>;

describe.each([
  ['this process', here],
  ['another process', elsewhere],
])('a call answered by %s', (_where, boot) => {
  it('carries what a middleware wrote in it', async () => {
    const app = await boot();
    const louder: AppMiddleware = (context, next) => {
      context.invocation = { ...context.invocation!, params: { word: 'LOUD' } };

      return next();
    };
    app.use(louder);

    expect(await say(app, 'quiet')).toBe('LOUD');
    await app.dispose();
  });

  it('reaches a middleware as its operation, and a refusal comes back naming it', async () => {
    const app = await boot();
    const seen: unknown[] = [];
    app.use(async (context, next) => {
      seen.push([context.address, context.frond, context.operation]);
      try {
        return await next();
      } catch (refusal) {
        seen.push((refusal as NotFoundError).toJSON());
        throw refusal;
      }
    });

    await expect(say(app, 'nothing')).rejects.toThrow('nothing to say');
    expect(seen).toEqual([
      ['echo', 'voice', 'say'],
      {
        code: 'NOT_FOUND',
        message: 'nothing to say',
        address: 'echo',
        operation: 'say',
        trackingId: expect.any(String),
      },
    ]);
    await app.dispose();
  });
});
