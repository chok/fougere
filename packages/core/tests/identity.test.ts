import { describe, it, expect } from 'vitest';
import { CallEnvelope } from '../src/identity/CallEnvelope.js';
import { identityFromEnv } from '../src/identity/CallIdentity.js';
import type { FrondIdentity } from '../src/identity/FrondIdentity.js';
// Making keys is a deployment gesture and lives on the Node entry — the test issues real
// ones rather than fixtures, because a fixture key proves nothing about the parsing.
import { generateKeyPair, issueGrant } from '../src/identity/identity-keys.js';

/** Exactly what `fougere keys` and `fougere grant` print. */
const packed = (pem: string) => Buffer.from(pem, 'utf8').toString('base64');

/** One ordinary call — the envelope binds it, so every signature names one. */
const CALL = { address: 'post', op: 'list' };

/** What `fougere keys issue <name>` produces, and what the deployment injects. */
function issue(root: { privateKey: string }, name: string): FrondIdentity {
  const pair = generateKeyPair();

  return {
    privateKey: pair.privateKey,
    grant: issueGrant(root.privateKey, name, pair.publicKey),
  };
}

describe('caller identity', () => {
  const root = generateKeyPair();

  it('admits a frond the receiver has never seen', async () => {
    // The receiver holds the root key alone — no list, no registration, no discovery.
    const blog = issue(root, 'blog');
    const verified = await CallEnvelope.verify(
      await CallEnvelope.sign(blog, { ...CALL, state: { user: { id: '1' } } }),
      root.publicKey,
      CALL,
    );

    expect(verified.caller).toBe('blog');
    expect(verified.state).toEqual({ user: { id: '1' } });
  });

  it('refuses a state nobody signed — the hole this closes', async () => {
    // What a reader used to post straight into `state` on a split receiver.
    await expect(
      CallEnvelope.verify('not.a.token', root.publicKey, CALL),
    ).rejects.toThrow();
  });

  it('refuses a frond signing under another frond name', async () => {
    // Same system, real key, wrong name: the grant is the authority, the envelope repeats.
    const reader = issue(root, 'reader');
    const forged = await CallEnvelope.sign(reader, {
      ...CALL,
      state: { user: { role: 'admin' } },
    });
    const header = JSON.parse(Buffer.from(forged.split('.')[0]!, 'base64url').toString());
    const payload = {
      iss: 'billing',
      state: {},
      bound: {},
      iat: Date.now(),
      exp: Date.now() + 60_000,
    };
    const tampered = [
      Buffer.from(JSON.stringify(header)).toString('base64url'),
      Buffer.from(JSON.stringify(payload)).toString('base64url'),
      forged.split('.')[2],
    ].join('.');

    await expect(CallEnvelope.verify(tampered, root.publicKey, CALL)).rejects.toThrow(
      /signature/,
    );
  });

  it('refuses a grant issued by another root', async () => {
    // A whole parallel system: valid signatures throughout, wrong authority.
    const outsider = generateKeyPair();
    const impostor = issue(outsider, 'blog');

    await expect(
      CallEnvelope.verify(await CallEnvelope.sign(impostor, CALL), root.publicKey, CALL),
    ).rejects.toThrow(/grant signature/);
  });

  it('names FOUGERE_GRANT when the grant it signs with is not one', async () => {
    const { privateKey } = generateKeyPair();

    await expect(
      CallEnvelope.sign({ privateKey, grant: 'pasted-by-half' }, CALL),
    ).rejects.toThrow('Malformed grant: FOUGERE_GRANT');
  });

  it('refuses a tampered state', async () => {
    const blog = issue(root, 'blog');
    const token = await CallEnvelope.sign(blog, {
      ...CALL,
      state: { user: { role: 'reader' } },
    });
    const [header, , signature] = token.split('.');
    const escalated = Buffer.from(
      JSON.stringify({
        iss: 'blog',
        state: { user: { role: 'admin' } },
        bound: {},
        iat: Date.now(),
        exp: Date.now() + 60_000,
      }),
    ).toString('base64url');

    await expect(
      CallEnvelope.verify([header, escalated, signature].join('.'), root.publicKey, CALL),
    ).rejects.toThrow(/signature/);
  });

  it('refuses an expired envelope', async () => {
    const blog = issue(root, 'blog');
    const token = await CallEnvelope.sign(blog, CALL);
    // Past the TTL and past the skew both — a signed call is not a session.
    const past = Date.now() - 10 * 60_000;
    const [header, , signature] = token.split('.');
    const stale = Buffer.from(
      JSON.stringify({ iss: 'blog', state: {}, bound: {}, iat: past, exp: past }),
    ).toString('base64url');

    await expect(
      CallEnvelope.verify([header, stale, signature].join('.'), root.publicKey, CALL),
    ).rejects.toThrow();
  });

  it('refuses a captured envelope replayed against another operation', async () => {
    // What signing the state alone could not stop: the signature stays valid, the grant
    // stays valid, and `post.list` becomes `post.delete` for as long as the TTL lasts.
    const blog = issue(root, 'blog');
    const listing = await CallEnvelope.sign(blog, { address: 'post', op: 'list' });

    await expect(
      CallEnvelope.verify(listing, root.publicKey, { address: 'post', op: 'delete' }),
    ).rejects.toThrow(/signed for a different call/);
  });

  it('refuses a captured envelope replayed with another input', async () => {
    const blog = issue(root, 'blog');
    const envelope = await CallEnvelope.sign(blog, {
      ...CALL,
      input: { title: 'hello' },
    });

    await expect(
      CallEnvelope.verify(envelope, root.publicKey, {
        ...CALL,
        input: { title: 'defaced' },
      }),
    ).rejects.toThrow(/signed for a different call/);
  });

  it('refuses it replayed with other arguments', async () => {
    // `restock('a1', 3, reader)` must not become `restock('a1', 3, admin)`.
    const blog = issue(root, 'blog');
    const envelope = await CallEnvelope.sign(blog, {
      ...CALL,
      args: ['a1', { quantity: 3 }, { id: 'reader' }],
    });

    await expect(
      CallEnvelope.verify(envelope, root.publicKey, {
        ...CALL,
        args: ['a1', { quantity: 3 }, { id: 'admin' }],
      }),
    ).rejects.toThrow(/signed for a different call/);
    await expect(CallEnvelope.verify(envelope, root.publicKey, CALL)).rejects.toThrow(
      /signed for a different call/,
    );
  });

  it('refuses it replayed against another row', async () => {
    // `post.get id=1` must not become `post.get id=2`.
    const blog = issue(root, 'blog');
    const mine = await CallEnvelope.sign(blog, {
      address: 'post',
      op: 'get',
      params: { id: '1' },
    });

    await expect(
      CallEnvelope.verify(mine, root.publicKey, {
        address: 'post',
        op: 'get',
        params: { id: '2' },
      }),
    ).rejects.toThrow(/signed for a different call/);
  });

  it('carries an anonymous call — no user, and it still passes', async () => {
    // The correction that matters: a visitor listing posts, a seed, a health check.
    const blog = issue(root, 'blog');

    expect(
      await CallEnvelope.verify(
        await CallEnvelope.sign(blog, CALL),
        root.publicKey,
        CALL,
      ),
    ).toEqual({ caller: 'blog', state: {} });
  });
});

describe('what the deployment injected', () => {
  const root = generateKeyPair();
  const frond = generateKeyPair();
  const grant = issueGrant(root.privateKey, 'blog', frond.publicKey);

  /** The seam most likely to be wrong: what the CLI PRINTS and what a boot READS. */
  it('reads back what `fougere keys` and `fougere grant` print', async () => {
    const caller = await identityFromEnv({
      FOUGERE_KEY: packed(frond.privateKey),
      FOUGERE_GRANT: grant,
    });
    const receiver = await identityFromEnv({ FOUGERE_ROOT_KEY: packed(root.publicKey) });

    const envelope = await caller.sign!({ ...CALL, state: { user: { id: 'alice' } } });

    expect(await receiver.verify!(envelope, CALL)).toEqual({
      caller: 'blog',
      state: { user: { id: 'alice' } },
    });
  });

  it('takes a pasted PEM too — base64 is a convenience, not a decree', async () => {
    const receiver = await identityFromEnv({ FOUGERE_ROOT_KEY: root.publicKey });
    const caller = await identityFromEnv({
      FOUGERE_KEY: frond.privateKey,
      FOUGERE_GRANT: grant,
    });

    expect((await receiver.verify!(await caller.sign!(CALL), CALL)).caller).toBe('blog');
  });

  it('trusting a root IS asking to refuse — no second flag says so', async () => {
    expect(
      (await identityFromEnv({ FOUGERE_ROOT_KEY: packed(root.publicKey) })).verify,
    ).toBeDefined();
  });

  it('answers with neither half when nothing was injected', async () => {
    // A laptop: no key to sign with, no root to trust. `serve()`'s loopback default
    // is what stands, and it is the whole of what stands.
    expect(await identityFromEnv({})).toEqual({});
  });

  it('a frond that only ANSWERS holds no key, and that is not an error', async () => {
    const receiver = await identityFromEnv({ FOUGERE_ROOT_KEY: packed(root.publicKey) });

    expect(receiver.sign).toBeUndefined();
    expect(receiver.verify).toBeTypeOf('function');
  });
});
