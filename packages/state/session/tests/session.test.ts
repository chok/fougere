/** What `session` reads and writes for one request: one reference in a cookie, every name in one row. */
import { describe, it, expect } from 'vitest';
import { createMemorySource } from '@fougere/adapter-memory';
import { States, type Storage, type StorageFor } from '@fougere/core';
import { StateSession } from '../src/index.js';

const session = States.resolve('session');
const carrier = (header?: string) => ({
  request: new Headers(header ? { cookie: header } : {}),
  response: new Headers(),
});

const DAY = 24 * 3600 * 1_000;

/** The session rows of an app, over a Map. */
function rowsOf(
  kept: { id: string; values: Record<string, string>; expiresAt?: Date }[] = [],
) {
  const rows = createMemorySource().storageFactory(
    StateSession as never,
    'stateSession',
  ) as unknown as Storage<StateSession>;

  return {
    rows,
    storageFor: ((entity: string) =>
      entity === 'stateSession' ? rows : undefined) as StorageFor,
    ready: Promise.all(kept.map((row) => rows.create(row))),
  };
}

const names = [
  { name: 'cart', options: {} },
  { name: 'draft', options: {} },
];

describe('a session-kept state', () => {
  it('writes every name into one row, and hands the caller its reference once', async () => {
    const { rows, storageFor } = rowsOf();
    const on = carrier();
    await session.read(on, names, storageFor);
    await session.write(
      on,
      [
        { name: 'cart', token: 'c.sig', options: {} },
        { name: 'draft', token: 'd.sig', options: {} },
      ],
      storageFor,
    );

    const [reference] = on.response.getSetCookie();
    const id = reference!.split(';')[0]!.split('=')[1]!;
    expect(reference).toMatch(
      /^session=[\w-]{43}; Path=\/; SameSite=Lax; HttpOnly; Max-Age=2592000$/,
    );
    expect((await rows.findById(id))!.values).toEqual({ cart: 'c.sig', draft: 'd.sig' });
    expect(await session.read(carrier(`session=${id}`), names, storageFor)).toEqual(
      new Map([
        ['cart', 'c.sig'],
        ['draft', 'd.sig'],
      ]),
    );
  });

  it('keeps the names a request did not write, and sets no reference the caller already holds', async () => {
    const { rows, storageFor, ready } = rowsOf([
      {
        id: 's1',
        values: { cart: 'c.sig', draft: 'd.sig' },
        expiresAt: new Date(Date.now() + 29 * DAY),
      },
    ]);
    await ready;
    const on = carrier('session=s1');
    await session.read(on, names, storageFor);
    await session.write(
      on,
      [{ name: 'cart', token: undefined, options: {} }],
      storageFor,
    );

    expect((await rows.findById('s1'))!.values).toEqual({ draft: 'd.sig' });
    expect(on.response.getSetCookie()).toEqual([]);
  });

  it('reads an expired session as none, and a new one takes the expired rows away', async () => {
    const { rows, storageFor, ready } = rowsOf([
      { id: 'gone', values: { cart: 'c.sig' }, expiresAt: new Date(Date.now() - 1_000) },
      { id: 'lost', values: { cart: 'c.sig' }, expiresAt: new Date(Date.now() - DAY) },
      { id: 'other', values: { cart: 'c.sig' }, expiresAt: new Date(Date.now() + DAY) },
    ]);
    await ready;
    const on = carrier('session=gone');

    expect(await session.read(on, names, storageFor)).toEqual(new Map());
    await session.write(
      on,
      [{ name: 'cart', token: 'new.sig', options: {} }],
      storageFor,
    );

    expect((await rows.list()).map((row) => row.values.cart).sort()).toEqual([
      'c.sig',
      'new.sig',
    ]);
    expect(await rows.findById('other')).toBeDefined();
  });

  it('loses nothing two requests of one caller write at the same time', async () => {
    const { rows, storageFor, ready } = rowsOf([
      {
        id: 's1',
        values: { cart: 'old.sig' },
        expiresAt: new Date(Date.now() + 29 * DAY),
      },
    ]);
    await ready;
    const [one, other] = [carrier('session=s1'), carrier('session=s1')];
    for (const on of [one, other]) await session.read(on, names, storageFor);
    await session.write(one, [{ name: 'cart', token: 'c.sig', options: {} }], storageFor);
    await session.write(
      other,
      [{ name: 'draft', token: 'd.sig', options: {} }],
      storageFor,
    );

    expect((await rows.findById('s1'))!.values).toEqual({
      cart: 'c.sig',
      draft: 'd.sig',
    });
  });

  it('is renewed by a visit past half its life, and its cookie with it', async () => {
    const { rows, storageFor, ready } = rowsOf([
      { id: 's1', values: { cart: 'c.sig' }, expiresAt: new Date(Date.now() + DAY) },
    ]);
    await ready;
    const on = carrier('session=s1');
    await session.read(
      on,
      [{ name: 'cart', options: { maxAge: 7 * 24 * 3600 } }],
      storageFor,
    );

    expect((await rows.findById('s1'))!.expiresAt!.getTime()).toBeGreaterThan(
      Date.now() + 6 * DAY,
    );
    expect((await rows.findById('s1'))!.values).toEqual({ cart: 'c.sig' });
    expect(on.response.getSetCookie()).toEqual([
      'session=s1; Path=/; SameSite=Lax; HttpOnly; Max-Age=604800',
    ]);
  });
});
