import { afterEach, describe, expect, it } from 'vitest';
import { frond, type FrondDescriptor } from '@fougere/core';
import { entity, primary, text } from '@fougere/schema';
import { AuthAdapter } from '../src/adapter/AuthAdapter.js';
import { AuthUser, betterAuth } from '../src/index.js';
import { ADA, AuthFixture } from './AuthFixture.js';

let fixture: AuthFixture;
afterEach(async () => { await fixture?.app.dispose(); });
const booted = async (...given: Parameters<typeof AuthFixture.boot>) => (fixture = await AuthFixture.boot(...given));

describe('a sign-up', () => {
  it('gives one address to one account, two people asking at once included', async () => {
    const { ask } = await booted();
    const statuses = (await Promise.all([1, 2].map(() => ask.call(fixture, '/sign-up/email', { body: ADA })))).map(({ status }) => status);

    expect(statuses.sort()).toEqual([200, 422]);
    expect(await fixture.rows('user')).toHaveLength(1);
  });

  it('leaves nothing behind when it breaks halfway, so it can be tried again', async () => {
    await booted();
    fixture.breaks('account.create');
    expect((await fixture.ask('/sign-up/email', { body: ADA })).status).toBeGreaterThanOrEqual(400);
    expect(await fixture.rows('user')).toEqual([]);

    fixture.breaks();
    await fixture.signUp();
    expect((await fixture.ask('/sign-in/email', { body: ADA })).status).toBe(200);
  });
});

describe('the sessions of a person', () => {
  it('are listed, and closed but the one that asks', async () => {
    await booted();
    const cookie = await fixture.signUp();
    await fixture.ask('/sign-in/email', { body: ADA });

    expect(await (await fixture.ask('/list-sessions', { cookie })).json()).toHaveLength(2);
    await fixture.ask('/revoke-other-sessions', { cookie, body: {} });
    expect(await fixture.rows('session')).toHaveLength(1);
  });
});

describe('what better-auth asks of the rows', () => {
  const adapterOver = () => AuthAdapter.database(new Map([['session', fixture.app.storageFor('session')!]]))({} as never);

  it('is every criterion, the key being one among them', async () => {
    await booted();
    await fixture.signUp();
    const [session] = await fixture.rows('session');
    const adapter = adapterOver();
    await adapter.delete({ model: 'session', where: [{ field: 'id', value: session!.id }, { field: 'userId', value: 'someone-else' }] });

    expect(await fixture.rows('session')).toHaveLength(1);
  });

  it('is counted and paged by the storage, criteria included', async () => {
    await booted();
    await fixture.signUp();
    for (const _ of [1, 2, 3]) await fixture.ask('/sign-in/email', { body: ADA });
    const live = [{ field: 'expiresAt', operator: 'gt' as const, value: new Date() }];

    expect(await adapterOver().count({ model: 'session', where: live })).toBe(4);
    expect(await adapterOver().findMany({ model: 'session', where: live, limit: 2, offset: 1, sortBy: { field: 'createdAt', direction: 'desc' } })).toHaveLength(2);
  });

  it('is refused by name when a storage has no way to say it', async () => {
    await booted();

    await expect(adapterOver().findOne({ model: 'session', where: [{ field: 'token', operator: 'starts_with', value: 'a' }] })).rejects.toThrow(/'starts_with' on 'token'/);
    await expect(adapterOver().findOne({ model: 'passkey', where: [{ field: 'id', value: 'a' }] })).rejects.toThrow(/passkey/);
  });
});

describe('the entities of the project beside those of the auth', () => {
  class Account extends entity({ id: primary(), label: text() }) {}
  class User extends AuthUser.extend({ nickname: text() }).anchor() {}
  class Contact extends entity({ id: primary(), name: text(), email: text() }) {}
  const beside = (one: FrondDescriptor) => AuthFixture.boot({ fronds: [one] });

  it('refuse the start when one would share the rows people sign in with', async () => {
    await expect(beside(frond('bank', { entities: [Account] }))).rejects.toThrow(/\[auth-entity-name-taken\] bank\.Account[\s\S]*label[\s\S]*Rename yours/);
    await expect(beside(frond('people', { entities: [User] }))).rejects.toThrow(/betterAuth\(\{ user: User \}\)/);
  });

  it('refuse a user whose address two accounts could share', () => {
    expect(() => betterAuth({ user: Contact as never, secret: 'x'.repeat(32) })).toThrow(/\[auth-email-not-unique\] Contact\.email/);
  });
});
