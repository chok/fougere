/** Whatever error a line is given, it shows what broke once, and under the id its caller was told. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, FougereError, Logger } from '../src/index.js';

const printed = (error: unknown): unknown[] => {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  new Logger('shop', { color: false }).error('cart.list', error);

  return spy.mock.calls[0]!.slice(1);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('an error in a line', () => {
  const bug = new TypeError('no such column');

  it('is written as it is when it is not one of Fougere', () => {
    expect(printed(bug)).toEqual(['cart.list', bug]);
  });

  it('is what broke, under the id of the FougereError that holds it', () => {
    const error = FougereError.from(bug);

    expect(printed(error)).toEqual(['cart.list', `#${error.trackingId}`, bug]);
  });

  it('keeps the words of the one thrown for it', () => {
    const error = new FougereError('Could not list', { cause: FougereError.from(bug) });

    expect(printed(error)).toEqual([
      'cart.list',
      `#${error.trackingId}`,
      'Could not list',
      bug,
    ]);
  });

  it('is itself when it holds none', () => {
    const error = new ConflictError('taken');

    expect(printed(error)).toEqual(['cart.list', `#${error.trackingId}`, error]);
  });
});
