/** The sign-in answers under its own path, whatever host the request came through. */
import { createContainer } from '@fougere/container';
import { createMemoryStorage } from '@fougere/adapter-memory';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, type App } from '@fougere/core';
import { betterAuth } from '../src/index.js';

const origin = 'http://localhost:4000';
let app: App;
beforeAll(async () => {
  app = await createApp({
    fronds: [betterAuth({ secret: 'x'.repeat(32), baseUrl: origin, basePath: '/auth', providers: { credential: { minPasswordLength: 6, autoSignIn: true } } })],
    storageFactory: createMemoryStorage,
    createContainer,
  });
});
afterAll(() => app.dispose());

const ask = async (path: string, init: RequestInit = {}) => {
  const [mount] = app.mounts;

  return (await mount!.answer(app, new Request(`${origin}${mount!.path(app)}${path}`, init), async () => ({})))!;
};
const post = (body: object): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body) });

describe('the sign-in of an app', () => {
  it('signs a person up, and reads them back from the cookie it gave', async () => {
    const signedUp = await ask('/sign-up/email', post({ name: 'Ada', email: 'ada@example.com', password: 'analytical' }));
    const cookie = signedUp.headers.getSetCookie().map((set) => set.split(';')[0]).join('; ');

    expect(signedUp.status).toBe(200);
    expect(await (await ask('/get-session', { headers: { cookie } })).json()).toMatchObject({ user: { name: 'Ada' } });
  });

  it('refuses a wrong password', async () => {
    expect((await ask('/sign-in/email', post({ email: 'ada@example.com', password: 'mechanical' }))).status).toBe(401);
  });
});
