import { afterEach, describe, expect, it } from 'vitest';
import type { Logger } from '@fougere/core';
import { AuthMailer, betterAuth, type AuthUser } from '../src/index.js';
import { ADA, AuthFixture, ORIGIN } from './AuthFixture.js';

let fixture: AuthFixture | undefined;
afterEach(async () => {
  await fixture?.app.dispose();
  fixture = undefined;
});

const sent: { to: string; url: string; hasLogger: boolean }[] = [];
class Mailer extends AuthMailer {
  constructor(private readonly logger: Logger) {
    super();
  }

  async resetPassword(user: InstanceType<typeof AuthUser>, url: string): Promise<void> {
    sent.push({ to: user.email, url, hasLogger: typeof this.logger.info === 'function' });
  }
}

const forgotten = { email: ADA.email, redirectTo: `${ORIGIN}/new-password` };

describe('a forgotten password', () => {
  it('is written again through the address the mailer of the project sends', async () => {
    fixture = await AuthFixture.boot({ mailer: { ctor: Mailer, deps: ['Logger'] } });
    await fixture.signUp();
    expect(
      (await fixture.ask('/request-password-reset', { body: forgotten })).status,
    ).toBe(200);
    expect(sent).toMatchObject([{ to: ADA.email, hasLogger: true }]);

    const token = new URL(sent[0]!.url).pathname.split('/').at(-1);
    expect(
      (
        await fixture.ask('/reset-password', {
          body: { token, newPassword: 'mechanical' },
        })
      ).status,
    ).toBe(200);

    expect((await fixture.ask('/sign-in/email', { body: ADA })).status).toBe(401);
    expect(
      (await fixture.ask('/sign-in/email', { body: { ...ADA, password: 'mechanical' } }))
        .status,
    ).toBe(200);
    expect(
      (
        await fixture.ask('/reset-password', {
          body: { token, newPassword: 'again-once' },
        })
      ).status,
    ).toBe(400);
  });

  it('cannot be, where the project sends nothing', async () => {
    fixture = await AuthFixture.boot();
    await fixture.signUp();

    expect(
      await (await fixture.ask('/request-password-reset', { body: forgotten })).json(),
    ).toMatchObject({ code: 'RESET_PASSWORD_DISABLED' });
  });
});

describe('the secret', () => {
  it('stops the start when it is empty, and not the reading of the config', async () => {
    expect(() => betterAuth({ secret: '' })).not.toThrow();
    await expect(AuthFixture.boot({ secret: '' })).rejects.toThrow(
      /\[auth-secret-missing\][\s\S]*openssl rand -base64 32/,
    );
  });
});
