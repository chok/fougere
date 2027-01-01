/**
 * The gap TypeScript cannot see.
 *
 * `fougere sync` wrote the consumer's copy three weeks ago; the producer moved on. It
 * still compiles — the consumer's types are the old ones, and they are consistent with
 * themselves. Production is where that is found today.
 *
 * The two fixtures here are the same frond at two moments: a bound that moved, an
 * operation that went away, and a required field added to an event.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { createPeerRunner, type IdentityCard } from '@fougere/core';
import { Invocation } from '@fougere/core/contract';
import { testApp, CardDrift } from '../src/index.js';

/** Asked the way a consumer asks: `rpc.discover`, through the facade, not through an import. */
const cardOf = async (fixture: string): Promise<IdentityCard> => {
  await using app = await testApp({ root: join(import.meta.dirname, fixture) });

  return (await createPeerRunner(app)(
    { address: 'rpc', op: 'discover' },
    Invocation.empty,
  )) as IdentityCard;
};

describe('a card against the one it was copied from', () => {
  it('agrees with itself', async () => {
    const mine = await cardOf('fixtures-drift-old');

    expect(new CardDrift(mine, mine, 'blog').isEmpty()).toBe(true);
  });

  it('names the operation the producer no longer serves', async () => {
    const drift = new CardDrift(
      await cardOf('fixtures-drift-old'),
      await cardOf('fixtures-drift-new'),
      'blog',
    );

    expect(drift.missingOps).toEqual([{ facade: 'post', ops: ['publish'] }]);
  });

  it('names the bound that moved under a facade still called', async () => {
    const drift = new CardDrift(
      await cardOf('fixtures-drift-old'),
      await cardOf('fixtures-drift-new'),
      'blog',
    );

    expect(
      drift.shapes.flatMap((one) => one.changes.map((change) => change.kind)),
    ).toContain('reshaped');
  });

  it('names the required field added to an event, which its readers leave out', async () => {
    const drift = new CardDrift(
      await cardOf('fixtures-drift-old'),
      await cardOf('fixtures-drift-new'),
      'blog',
    );

    expect(drift.events.map((one) => one.event)).toContain('postPublished');
    expect(drift.lines.join('\n')).toMatch(/the readers leave it out until they re-sync/);
  });

  it('reads as lines a deploy can act on', async () => {
    const drift = new CardDrift(
      await cardOf('fixtures-drift-old'),
      await cardOf('fixtures-drift-new'),
      'blog',
    );

    expect(drift.isEmpty()).toBe(false);
    expect(drift.lines.length).toBeGreaterThan(0);
  });
});
