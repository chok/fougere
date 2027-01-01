import { afterEach, describe, expect, it } from 'vitest';
import { Caller, stateFor } from '@fougere/app';
import { frond } from '@fougere/core';
import { oneOf, optional, readOnly } from '@fougere/schema';
import { AuthUser } from '../src/index.js';
import { answer } from '@fougere/app/answer';
import { AuthFixture, ORIGIN } from './AuthFixture.js';

const DAY = 86_400_000;

let fixture: AuthFixture;
afterEach(() => fixture.app.dispose());

/** A person signed in five days ago, with two days left. */
async function signedInDaysAgo(): Promise<string> {
  fixture = await AuthFixture.boot({ sessionTtl: 7 * DAY });
  const cookie = await fixture.signUp();
  const [session] = await fixture.rows('session');
  await fixture.app
    .storageFor('session')!
    .update(session!.id, { expiresAt: new Date(Date.now() + 2 * DAY) });

  return cookie;
}

const daysLeft = async () =>
  Math.round((Number((await fixture.rows('session'))[0]!.expiresAt) - Date.now()) / DAY);
const call = (cookie: string) =>
  new Request(`${ORIGIN}/_fougere/call`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'session.get', params: {} }),
  });

describe('who a request comes from', () => {
  it('stays signed in by visiting: the session and the cookie are extended together', async () => {
    const cookie = await signedInDaysAgo();
    const response = (await answer(fixture.app, call(cookie)))!;

    expect(await response.json()).toMatchObject({ result: { user: { name: 'Ada' } } });
    expect(await daysLeft()).toBe(7);
    expect(response.headers.getSetCookie().join()).toMatch(
      /session_token=.*Max-Age=604800/,
    );
  });

  it('extends nothing where no cookie can be sent back', async () => {
    const cookie = await signedInDaysAgo();

    expect(await stateFor(new Headers({ cookie }), fixture.app)).toMatchObject({
      user: { name: 'Ada' },
    });
    expect(await daysLeft()).toBe(2);
  });

  it('is an outage when the sessions cannot be read, and not nobody', async () => {
    const cookie = await signedInDaysAgo();
    fixture.breaks('session.findBy');

    await expect(Caller.in(fixture.app, new Headers({ cookie }))).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
    expect(await (await answer(fixture.app, call(cookie)))!.json()).toMatchObject({
      error: { data: { code: 'SERVICE_UNAVAILABLE' } },
    });
  });
});

describe('a field of the user callers may not write', () => {
  it('travels with whoever is signed in', async () => {
    class User extends AuthUser.extend({
      role: readOnly(optional(oneOf('admin', 'reader'))),
    }).anchor() {}
    fixture = await AuthFixture.boot({
      user: User as never,
      fronds: [frond('user', { entities: [User] })],
    });
    const cookie = await fixture.signUp();
    const [user] = await fixture.rows('user');
    await fixture.app.storageFor('user')!.update(user!.id, { role: 'admin' });

    expect(await (await answer(fixture.app, call(cookie)))!.json()).toMatchObject({
      result: { user: { role: 'admin' } },
    });
  });
});
