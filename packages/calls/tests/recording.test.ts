/** What is kept of a call: its beginning, its end, what it was made inside, and what it asked for. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPeerRunner, type App, type CallPage } from '@fougere/core';
import { createSqliteSource } from '@fougere/adapter-sql';
import { log } from '@fougere/log';
import { Recording } from '../src/Recording.js';
import { ask, Placed, shop } from './app.js';

let app: App;
afterEach(() => app.dispose());

const read = (since = 0, run?: string) =>
  createPeerRunner(app)(
    { address: 'rpc', op: 'calls' },
    { params: {}, query: {}, input: { since, run }, state: {} },
  ) as Promise<CallPage>;
const recording = () => app.container.resolve<Recording>('Recording');

describe('a call', () => {
  it('is heard again by a reader who saw it running', async () => {
    app = await shop();
    const waiting = ask(app, 'wait');
    const seen = await read();
    expect(seen.calls).toMatchObject([{ operation: 'wait', status: 'running' }]);

    await waiting;
    const [ended, ...others] = (await read(seen.cursor, seen.run)).calls;
    expect(others).toEqual([]);
    expect(ended).toMatchObject({ id: seen.calls[0]!.id, status: 'ok' });
    expect(ended!.ms).toBeGreaterThanOrEqual(50);
  });

  it('names the one it was made inside, a listener of its event included', async () => {
    app = await shop();
    await ask(app, 'place', { title: 'fern' });
    await vi.waitFor(async () => expect((await read()).calls).toHaveLength(3));
    const { calls } = await read();
    const place = calls.find(({ operation }) => operation === 'place')!;

    expect(place).not.toHaveProperty('parent');
    expect(
      calls
        .filter(({ parent }) => parent === place.id)
        .map(({ operation }) => operation)
        .sort(),
    ).toEqual(['reserve', 'send']);
  });

  it('is refused when its caller was answered, and failed when something broke', async () => {
    app = await shop();
    await ask(app, 'refuse');
    await ask(app, 'crash');
    await ask(app, 'nope');

    expect(
      (await read()).calls.map(({ operation, status, refusal }) => [
        operation,
        status,
        refusal?.code,
      ]),
    ).toEqual([
      ['refuse', 'refused', 'CONFLICT'],
      ['crash', 'failed', 'TypeError'],
      ['nope', 'refused', 'NOT_FOUND'],
    ]);
  });

  it('says which field was refused, and the line a failure comes from', async () => {
    app = await shop();
    await ask(app, 'place');
    await ask(app, 'crash');
    const [refused, failed] = (await read()).calls;

    expect(refused!.refusal).toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: [{ path: 'title', message: 'Required' }],
    });
    expect(refused!.refusal).not.toHaveProperty('at');
    expect(failed!.refusal).toMatchObject({
      at: expect.stringMatching(/^tests\/app\.ts:\d+$/),
      trackingId: expect.any(String),
    });
  });

  it('says that an event called it, where nobody asked', async () => {
    app = await shop();
    await ask(app, 'place', { title: 'fern' });
    await vi.waitFor(async () => expect((await read()).calls).toHaveLength(3));

    expect(
      (await read()).calls
        .filter(({ isAnnounced }) => isAnnounced)
        .map(({ operation }) => operation),
    ).toEqual(['send']);
  });

  it('is counted when it is dropped, so a busy moment never reads as a quiet one', async () => {
    app = await shop({ max: 2 });
    for (let count = 0; count < 5; count++) await ask(app, 'refuse');

    expect(await read()).toMatchObject({ dropped: 3, calls: [{ id: 4 }, { id: 5 }] });
  });
});

describe('a reader of an app that started again', () => {
  it('is given all of the new one, whatever it had read of the other', async () => {
    app = await shop();
    for (let count = 0; count < 4; count++) await ask(app, 'refuse');
    const before = await read();
    await app.dispose();

    app = await shop();
    await ask(app, 'crash');
    expect(
      (await read(before.cursor, before.run)).calls.map(({ operation }) => operation),
    ).toEqual(['crash']);
  });
});

describe('what a call did', () => {
  it('is a line of its own, and not of the operation it called', async () => {
    app = await shop();
    await ask(app, 'place', { title: 'fern' });
    await vi.waitFor(() =>
      expect(
        recording()
          .lines.since(0)
          .entries.some(({ message }) => message === 'reserving fern'),
      ).toBe(true),
    );
    const line = recording()
      .lines.since(0)
      .entries.find(({ message }) => message === 'reserving fern')!;
    const reserve = (await read()).calls.find(
      ({ operation }) => operation === 'reserve',
    )!;

    expect(line.call).toBe(reserve.id);
  });

  it('leaves to the call what `log()` says of it in the terminal', async () => {
    app = await shop({}, [log()]);
    await ask(app, 'place', { title: 'fern' });
    await vi.waitFor(() =>
      expect(
        recording()
          .lines.since(0)
          .entries.some(({ message }) => message === 'reserving fern'),
      ).toBe(true),
    );

    expect(
      recording()
        .lines.since(0)
        .entries.filter(({ call }) => call !== undefined)
        .map(({ message }) => message),
    ).toEqual(['reserving fern']);
  });

  it('is a statement of the app that waits for it, and never the values it was given', async () => {
    app = await shop();
    const source = createSqliteSource({ path: ':memory:' });
    await source.migrate!({ entities: new Map([['placed', Placed]]) });
    const placed = source.storageFactory(Placed, 'placed');
    app.use('order', async (_context, next) => {
      await placed.findAllBy({ order: 'a secret' });

      return next();
    });
    await ask(app, 'refuse');
    const [refused] = (await read()).calls;

    expect(
      recording()
        .statements.since(0)
        .entries.filter(({ call }) => call !== undefined),
    ).toMatchObject([{ call: refused!.id, verb: 'select', parameters: 1 }]);
    expect(refused!.statements).toBe(1);
    expect(JSON.stringify(recording().statements.since(0))).not.toContain('a secret');
    await source.close!();
  });
});
