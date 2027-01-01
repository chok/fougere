/** A fault or an answer no call would meet: the test would pass having proved nothing. */
import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { ConflictError } from '@fougere/core';
import { down, refused, testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-apart');

describe('a fault', () => {
  it('is refused on an operation this test mounts', async () => {
    await expect(
      testApp({ root, split: false, faults: { 'price.total': down() } }),
    ).rejects.toThrow(
      /\[faults\] 'price\.total' is answered by its own code in this test, so no call to it can break\. .*split: true/,
    );
  });

  it('is refused on a name no frond serves, which lists those of its address', async () => {
    await expect(
      testApp({ root, split: true, faults: { 'price.totl': down() } }),
    ).rejects.toThrow("[faults] No frond serves 'price.totl'. It serves price.total.");
  });

  it('is refused where the app reaches each frond at its own url', async () => {
    await expect(
      testApp({ root, topology: true, faults: { 'price.total': down() } }),
    ).rejects.toThrow(/is answered by its own code/);
  });
});

describe('an answer given for an operation', () => {
  it('is refused on one this test mounts', async () => {
    await expect(
      testApp({ root, split: false, stub: { 'price.total': 1 } }),
    ).rejects.toThrow(/\[stub\] 'price\.total' is answered by its own code/);
  });

  it('is refused where a process answers it', async () => {
    await expect(
      testApp({ root, split: true, stub: { 'price.total': 1 } }),
    ).rejects.toThrow(/\[stub\] 'price\.total' is answered by its own code/);
  });

  it('is refused on a name no frond serves', async () => {
    await expect(
      testApp({ root, fronds: ['cart'], stub: { 'nothing.here': 1 } }),
    ).rejects.toThrow("[stub] No frond serves 'nothing.here'.");
  });
});

describe('a refusal of another process', () => {
  class SoldOut extends ConflictError {
    static override readonly code = 'SOLD_OUT';
  }

  it('may be an error of your own, read under its code and its kind', async () => {
    await using app = await testApp({
      root,
      split: true,
      faults: { 'price.total': refused(new SoldOut('No seat left')) },
    });

    const failure = await app.call('cart.checkout').catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ConflictError);
    expect(failure).toMatchObject({ code: 'SOLD_OUT', message: 'No seat left' });
  });
});
