import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, FougereError, toPublicError } from '../src/index.js';

/** What a caller reads of anything a handler threw. */
afterEach(() => vi.restoreAllMocks());

describe('toPublicError', () => {
  it('never lets an internal message out — and logs it, so it exists once', () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(toPublicError(new Error('SELECT * FROM users WHERE token = abc'))).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Internal error',
      trackingId: expect.any(String),
    });
    expect(logged).toHaveBeenCalledOnce();
    expect(String(logged.mock.calls[0]!.join(' '))).toContain('SELECT');
  });

  it('says a refusal whole', () => {
    expect(toPublicError(new ConflictError('already published'))).toEqual({
      code: 'CONFLICT',
      message: 'already published',
      trackingId: expect.any(String),
    });
  });

  it('does not take a foreign `code` for an error code', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(
      toPublicError(Object.assign(new Error('bad'), { code: 'SOME_RANDOM_CODE' })).code,
    ).toBe('INTERNAL_ERROR');
  });

  it('keeps where it happened, which is what makes it findable', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(
      toPublicError(
        new FougereError('boom', { address: 'product', operation: 'create' }),
      ),
    ).toMatchObject({
      address: 'product',
      operation: 'create',
      message: 'Internal error',
    });
  });
});
