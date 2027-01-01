/** Two processes over one database: what is to do is done by one of them, and what fails is said. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Call,
  createApp,
  frond,
  RouteAddress,
  type App,
  type Storage,
} from '@fougere/core';
import { createMemorySource } from '@fougere/adapter-memory';
import { Later, LaterRepository, Run, RunRepository, workflow } from '../src/index.js';

/** A storage whose reads take a moment, so another process moves in between. */
const slow = <T extends object>(storage: T): T =>
  new Proxy(storage, {
    get: (target, gesture) => {
      const value = (target as unknown as Record<PropertyKey, unknown>)[gesture];
      if (typeof value !== 'function') return value;

      return async (...given: unknown[]) => {
        const answer = await (value as (...args: unknown[]) => unknown).apply(
          target,
          given,
        );
        if (gesture === 'findById')
          await new Promise((resolve) => setTimeout(resolve, 5));

        return answer;
      };
    },
  });
const rowsOf = <T>(entity: unknown, name: string) =>
  slow(
    createMemorySource().storageFactory(entity as never, name),
  ) as unknown as Storage<T>;
const mail = (operation: string) =>
  new Call(new RouteAddress({ address: 'mail', operation }));

describe('one thing to do, two processes', () => {
  it('is a call kept for later that one of them makes', async () => {
    const rows = rowsOf<Later>(Later, 'later');
    const processes = [new LaterRepository(rows), new LaterRepository(rows)];
    await processes[0]!.keep(mail('send'), Date.now() - 1);
    const [{ id }] = (await processes[0]!.due()) as [Later];

    expect((await Promise.all(processes.map((one) => one.take(id)))).sort()).toEqual([
      'busy',
      'taken',
    ]);
    await processes[0]!.done(id);
    expect(await processes[1]!.take(id)).toBe('busy');
  });

  it('is a release that one of them drives', async () => {
    const rows = rowsOf<Run>(Run, 'run');
    const processes = ['one', 'other'].map((owner) => ({
      owner,
      runs: new RunRepository(rows),
    }));
    const opened = await Promise.all(
      processes.map(({ owner, runs }) => runs.open('user', 'ada', owner)),
    );

    expect(opened.sort()).toEqual(['busy', 'taken']);
  });
});

describe('a call that fails at its hour', () => {
  let app: App;
  afterEach(async () => {
    await app.dispose();
    vi.restoreAllMocks();
  });

  it('is said, and kept to be made again', async () => {
    const said: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((...line: unknown[]) => {
      said.push(line.join(' '));
    });
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    class MailHandler {
      async send(): Promise<string> {
        throw new Error('the mail server is down');
      }
    }
    const { storageFactory } = createMemorySource();
    app = await createApp({
      storageFactory,
      fronds: [
        frond('mail', {
          handlers: [{ ctor: MailHandler, operations: { send: { binding: [] } } }],
        }),
      ],
      extensions: [workflow({ sweepMs: 5 })],
    });
    await app.dispatch(
      new Call(new RouteAddress({ address: 'mail', operation: 'send' }), {
        runAt: Date.now(),
      }),
    );
    await vi.waitFor(() =>
      expect(said.join('\n')).toMatch(
        /mail\.send.*failed #\w+[\s\S]*the mail server is down/,
      ),
    );

    expect(await app.storageFor('later')!.list()).toHaveLength(1);
  });
});
