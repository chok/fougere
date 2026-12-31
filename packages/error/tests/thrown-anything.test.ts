import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorParser, FougereError, NotFoundError, PublicError } from '../src/index.js';

describe('an error made of anything thrown', () => {
  it.each<[string, unknown]>([
    ['a text', 'boom'], ['nothing', undefined], ['null', null], ['a symbol', Symbol('boom')],
    ['an object with no prototype', Object.create(null)],
    ['an object that refuses to be a text', { toString() { throw new Error('no'); } }],
  ])('%s', (_kind, thrown) => {
    const error = FougereError.from(thrown);
    expect(error).toBeInstanceOf(FougereError);
    expect(typeof error.message).toBe('string');
  });

  it('has one id, however many times the same error is read', () => {
    const thrown = new Error('boom');
    const { trackingId } = FougereError.from(thrown);
    expect(FougereError.from(thrown).trackingId).toBe(trackingId);
    expect(new NotFoundError('no row', { cause: thrown }).trackingId).toBe(trackingId);
    expect(FougereError.from(new Error('boom')).trackingId).not.toBe(trackingId);
  });

  describe('its id', () => {
    afterEach(() => vi.restoreAllMocks());

    it.each([0, 0.5, 0.1])('has eight characters when the draw is %d', (draw) => {
      vi.spyOn(Math, 'random').mockReturnValue(draw);
      expect(new FougereError('boom').trackingId).toMatch(/^[0-9a-f]{8}$/);
    });
  });
});

describe('an error that is not public', () => {
  class SeatsError extends FougereError {
    static override readonly kind = 'NOT_FOUND';
  }

  it('is private on the other side of a process too, whatever kind it states', () => {
    const received = ErrorParser.parse(JSON.parse(JSON.stringify(new SeatsError('/etc/seats.json'))));
    expect(received).not.toBeInstanceOf(PublicError);
  });
});
