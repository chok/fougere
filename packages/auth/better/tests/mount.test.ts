/** The sign-in answers under its own path, whatever host the request came through. */
import { createMemorySource } from '@fougere/adapter-memory';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, frond, type App } from '@fougere/core';
import { date, oneOf, optional } from '@fougere/schema';
import { AuthUser, betterAuth } from '../src/index.js';

const origin = 'http://localhost:4000';
class Member extends AuthUser.extend({
  role: optional(oneOf('admin', 'reader')),
  since: optional(date()),
}).anchor() {}

let app: App;
beforeAll(async () => {
  app = await createApp({
    fronds: [
      frond('user', { entities: [Member] }),
      betterAuth({
        user: Member,
        secret: 'x'.repeat(32),
        baseUrl: origin,
        basePath: '/auth',
        providers: { credential: { minPasswordLength: 6, autoSignIn: true } },
      }),
    ],
    storageFactory: createMemorySource().storageFactory,
  });
});
afterAll(() => app.dispose());

const ask = async (path: string, init: RequestInit = {}) => {
  const [mount] = app.mounts;

  return (await mount!.answer(
    app,
    new Request(`${origin}${mount!.path(app)}${path}`, init),
    async () => ({}),
  ))!;
};
const post = (body: object): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', origin },
  body: JSON.stringify(body),
});

describe('the sign-in of an app', () => {
  it('signs a person up, and reads them back from the cookie it gave', async () => {
    const signedUp = await ask(
      '/sign-up/email',
      post({ name: 'Ada', email: 'ada@example.com', password: 'analytical' }),
    );
    const cookie = signedUp.headers
      .getSetCookie()
      .map((set) => set.split(';')[0])
      .join('; ');

    expect(signedUp.status).toBe(200);
    expect(
      await (await ask('/get-session', { headers: { cookie } })).json(),
    ).toMatchObject({ user: { name: 'Ada' } });
  });

  it('refuses a wrong password', async () => {
    expect(
      (
        await ask(
          '/sign-in/email',
          post({ email: 'ada@example.com', password: 'mechanical' }),
        )
      ).status,
    ).toBe(401);
  });

  it('gives back what the project adds to its user, which nobody signs up with', async () => {
    const claimed = await ask(
      '/sign-up/email',
      post({
        name: 'Eve',
        email: 'eve@example.com',
        password: 'analytical',
        role: 'admin',
      }),
    );
    const members = app.storageFor<{ id: string; email: string; role?: string }>(
      'member',
    )!;
    const eve = await members.findBy({ email: 'eve@example.com' });
    expect(claimed.status === 200 ? (eve?.role ?? null) : null).toBeNull();

    const ada = (await members.findBy({ email: 'ada@example.com' }))!;
    await members.update(ada.id, { role: 'admin' });
    const signedIn = await ask(
      '/sign-in/email',
      post({ email: 'ada@example.com', password: 'analytical' }),
    );
    const cookie = signedIn.headers
      .getSetCookie()
      .map((set) => set.split(';')[0])
      .join('; ');

    expect(
      await (await ask('/get-session', { headers: { cookie } })).json(),
    ).toMatchObject({ user: { name: 'Ada', role: 'admin' } });
  });
});
