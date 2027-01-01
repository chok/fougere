import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Providers } from '../src/Providers.js';
import { AuthFixture, ORIGIN } from './AuthFixture.js';
import { IdentityProvider } from './IdentityProvider.js';

let provider: IdentityProvider;
beforeAll(async () => {
  provider = await IdentityProvider.start({
    sub: 's1',
    email: 'ada@corp.example',
    email_verified: true,
    name: 'Ada',
  });
});
afterAll(() => provider.stop());

async function comeBack(fixture: AuthFixture): Promise<Response> {
  const start = await fixture.ask('/sign-in/social', {
    body: { provider: 'corp', callbackURL: `${ORIGIN}/home` },
  });
  const { url } = (await start.json()) as { url: string };
  const allowed = await fetch(url, { redirect: 'manual' });
  const { pathname, search } = new URL(allowed.headers.get('location')!);

  return fixture.ask(`${pathname.replace('/auth', '')}${search}`, {
    cookie: AuthFixture.cookieOf(start),
  });
}

describe('a sign-in through a provider', () => {
  it('comes back signed in, with one account however often the person returns', async () => {
    const fixture = await AuthFixture.boot({
      providers: {
        oidc: {
          corp: { issuer: provider.issuer, clientId: 'app', clientSecret: 'secret' },
        },
      },
    });
    const first = await comeBack(fixture);
    const second = await comeBack(fixture);

    expect([first, second].map((response) => response.headers.get('location'))).toEqual([
      `${ORIGIN}/home`,
      `${ORIGIN}/home`,
    ]);
    expect(await fixture.rows('user')).toMatchObject([{ email: 'ada@corp.example' }]);
    expect(await fixture.rows('account')).toHaveLength(1);
    expect(
      await (
        await fixture.ask('/get-session', { cookie: AuthFixture.cookieOf(second) })
      ).json(),
    ).toMatchObject({ user: { name: 'Ada' } });
    await fixture.app.dispose();
  });
});

describe('what better-auth is told of the providers', () => {
  it('is no way in when none is named', () => {
    const none = new Providers();

    expect([none.password, none.social, none.plugins]).toEqual([
      { enabled: false },
      {},
      [],
    ]);
  });

  it('tells a password, a provider it knows and one it has to find apart', () => {
    const google = { clientId: 'g', clientSecret: 's' };
    const providers = new Providers({
      credential: { minPasswordLength: 8 },
      google,
      oidc: { corp: { issuer: 'https://idp.example', clientId: 'a', clientSecret: 'b' } },
    });

    expect(providers.password).toEqual({ enabled: true, minPasswordLength: 8 });
    expect(providers.social).toEqual({ google });
    expect(providers.plugins.map(({ id }) => id)).toEqual(['generic-oauth']);
  });
});
