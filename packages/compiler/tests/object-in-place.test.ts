/** An object type written in a signature is judged like an entity: the scan writes it as JSON Schema. */
import { join } from 'node:path';
import { createApp, createLocalRunner, Invocation, type App } from '@fougere/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { emitAppOptions, scanProject, scannedAppOptions } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-object-in-place');

describe('an object written in place', () => {
  let app: App;
  const call = (op: string, input: unknown) =>
    createLocalRunner(app)({ address: 'invite', op }, Invocation.from({ input }));
  const sent = {
    email: 'ada@example.com',
    role: 'reader',
    note: null,
    teams: [{ name: 'core' }],
  };

  beforeAll(async () => {
    app = await createApp({
      ...(await scannedAppOptions(root)),
      storageFactory: (() => ({})) as never,
    });
  }, 30_000);
  afterAll(() => app.dispose());

  it('lets what the type admits through, a date read on the way', async () => {
    expect(await call('send', sent)).toEqual(sent);
    expect(
      await call('send', {
        ...sent,
        seats: 3,
        until: '2026-12-13T10:00:00Z',
        limits: { day: 4 },
      }),
    ).toMatchObject({ seats: 3, until: 'a Date', limits: { day: 4 } });
  });

  it.each([
    ['a property left out', { ...sent, email: undefined }, 'email: Required'],
    ['one the type does not have', { ...sent, zip: 1 }, 'zip: Unknown field'],
    [
      'the rule of the field it borrows',
      { ...sent, email: 'ada' },
      /email: String does not match/,
    ],
    ['a word out of the union', { ...sent, role: 'admin' }, /role: Unknown value/],
    [
      'null where the type says ?',
      { ...sent, seats: null },
      /seats: Expected number, got null/,
    ],
    ['an object inside it', { ...sent, teams: [{ size: 2 }] }, /teams\.0/],
  ])('refuses %s', async (_what, input, message) => {
    await expect(call('send', input)).rejects.toThrow(message);
  });

  it('reads one named by a type alias', async () => {
    expect(await call('ask', { email: 'ada@example.com' })).toBe('reader');
    await expect(call('ask', {})).rejects.toThrow('email: Required');
  });

  it('reads one taken apart where it is received, and writes a file that compiles', async () => {
    expect(await call('greet', { email: 'ada@example.com' })).toBe(
      'ada@example.com reader 0',
    );
    await expect(call('greet', {})).rejects.toThrow('email: Required');

    const written = emitAppOptions(await scanProject(root), {
      outFile: join(root, '.fougere/fronds.generated.ts'),
    });
    expect(written).toContain('greet: { params: { input: Card.');
  }, 30_000);

  it('reads an interface, what it extends and its type parameter', async () => {
    const page = {
      since: '2026-12-13T10:00:00Z',
      note: 'Draft',
      rows: [{ title: 'Fern' }],
      size: { width: 3 },
    };

    expect(await call('print', page)).toBe('Draft 2026 Fern 3');
    await expect(call('print', { ...page, note: undefined })).rejects.toThrow(
      'note: Required',
    );
    await expect(call('print', { ...page, since: undefined })).rejects.toThrow(
      'since: Required',
    );
    await expect(call('print', { ...page, rows: [{}] })).rejects.toThrow(/rows\.0/);
  });

  it('judges a choice of words outside the body too', async () => {
    const find = (query: object) =>
      createLocalRunner(app)(
        { address: 'invite', op: 'findAll' },
        Invocation.from({ query }),
      );

    expect(await find({ role: 'writer', size: '2' })).toBe('writer 2');
    await expect(find({ role: 'admin' })).rejects.toThrow(/^role: /);
    await expect(find({ role: 'reader', size: '3' })).rejects.toThrow(/^size: /);
  });

  it('says when it cannot check one, which holds itself or something JSON does not', async () => {
    const { diagnostics } = await scanProject(root);

    expect(diagnostics).toMatchObject([
      { code: 'input-unchecked', subject: 'InviteHandler.plant' },
      {
        code: 'input-unchecked',
        subject: 'InviteHandler.notify',
        message: expect.stringContaining('done: () => void'),
      },
    ]);
  }, 30_000);
});
