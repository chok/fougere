import { describe, expect, it } from 'vitest';
import { ErrorParser, FougereError, PublicError } from '../src/index.js';

describe('an error made of anything thrown', () => {
  it.each<[string, unknown]>([
    ['a text', 'boom'], ['nothing', undefined], ['null', null], ['a symbol', Symbol('boom')],
  ])('%s', (_kind, thrown) => {
    const error = FougereError.from(thrown);
    expect(error).toBeInstanceOf(FougereError);
    expect(typeof error.message).toBe('string');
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
