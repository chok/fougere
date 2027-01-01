/** An answer holding an entity keeps from its callers what the entity does, as an answer that is one. */
import { join } from 'node:path';
import {
  createApp,
  createLocalRunner,
  createPeerRunner,
  Invocation,
  type App,
} from '@fougere/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { emitAppOptions, scanProject, scannedAppOptions } from '../src/index.js';

const root = (name: string) => join(import.meta.dirname, name);
const ada = { id: 'u1', name: 'Ada', since: '2026' };

describe('an answer holding an entity', () => {
  let app: App;
  const call = (op: string) =>
    createLocalRunner(app)({ address: 'user', op }, Invocation.empty);

  beforeAll(async () => {
    app = await createApp({
      ...(await scannedAppOptions(root('fixtures-answer-holding'))),
      storageFactory: (() => ({})) as never,
    });
  }, 30_000);
  afterAll(() => app.dispose());

  it.each([
    ['findBoth', { user: ada, count: 1 }],
    ['findTeam', { name: 'core', members: [ada], lead: ada }],
    ['listPairs', [{ left: ada, right: null }]],
    ['findInferred', { deep: { user: ada }, at: '2026-12-14T00:00:00.000Z' }],
    ['findCard', { card: { id: 'u1', name: 'Ada' } }],
  ])('%s leaves the password out', async (op, answer) => {
    expect(await call(op)).toEqual(answer);
  });

  it('hands over a Date inside it as a Date, here or from another process', async () => {
    const far = createPeerRunner(app);
    await using near = await createApp({
      fronds: [],
      remotes: { team: 'mem://team' },
      remoteTransport: () => async (called, invocation) =>
        JSON.parse(JSON.stringify((await far(called, invocation)) ?? null)) as unknown,
    });
    const answer = { deep: { user: ada }, at: new Date('2026-12-14T00:00:00Z') };

    expect(await app.facadeFor('user')!.findInferred!()).toEqual(answer);
    expect(await near.facadeFor('user')!.findInferred!()).toEqual(answer);
  });

  it('refuses one whose type cannot be read, and only when it holds a field to keep', async () => {
    const scan = await scanProject(root('fixtures-answer-holding-unread'));

    expect(scan.diagnostics).toMatchObject([
      {
        code: 'answer-unmasked',
        subject: 'UserHandler.findEither',
        severity: 'blocking',
        message: expect.stringContaining('which holds User'),
      },
    ]);
    expect(() => emitAppOptions(scan)).toThrow(/answer-unmasked/);
  }, 30_000);

  it('refuses a computed field of a type that cannot be read, when it holds a field to keep', async () => {
    const scan = await scanProject(root('fixtures-computed-unread'));

    expect(scan.diagnostics).toMatchObject([
      {
        code: 'answer-unmasked',
        subject: 'TeamPresenter.lead',
        severity: 'blocking',
        message: expect.stringContaining('answers User'),
      },
    ]);
  }, 30_000);
});
