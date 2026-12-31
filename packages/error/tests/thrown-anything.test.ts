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
    const { id } = FougereError.from(thrown);
    expect(FougereError.from(thrown).id).toBe(id);
    expect(new NotFoundError('no row', { cause: thrown }).id).toBe(id);
    expect(FougereError.from(new Error('boom')).id).not.toBe(id);
  });

  describe('its id', () => {
    afterEach(() => vi.restoreAllMocks());

    it.each([0, 0.5, 0.1])('has eight characters when the draw is %d', (draw) => {
      vi.spyOn(Math, 'random').mockReturnValue(draw);
      expect(new FougereError('boom').id).toMatch(/^[0-9a-f]{8}$/);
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

describe('one failure, however deep it is', () => {
  it('keeps the id of what a native error was thrown for', () => {
    const missing = new NotFoundError('no row');
    expect(FougereError.from(new Error('while reading', { cause: missing })).id).toBe(missing.id);
    expect(FougereError.from(new Error('a', { cause: new Error('b', { cause: missing }) })).id).toBe(missing.id);
  });

  it('is read once when what was thrown is no error', () => {
    const thrown = { reason: 'boom' };
    expect(FougereError.from(thrown).id).toBe(FougereError.from(thrown).id);
  });

  it('ends when a cause leads back to itself', () => {
    const loop = new Error('a');
    loop.cause = loop;
    expect(FougereError.from(loop).id).toMatch(/^[0-9a-f]{8}$/);
  });

  it('is made of a value nothing can be read of', () => {
    const closed = { toString() { throw new Error('no'); }, get [Symbol.toStringTag]() { throw new Error('no'); } };
    expect(typeof FougereError.from(closed).message).toBe('string');
  });
});

describe('two native errors, one thrown for the other', () => {
  it.each(['the outer first', 'the inner first'])('have one id, %s', (order) => {
    const inner = new Error('inner');
    const outer = new Error('outer', { cause: inner });
    const [one, other] = order === 'the outer first' ? [outer, inner] : [inner, outer];

    expect(FougereError.from(one).id).toBe(FougereError.from(other).id);
  });
});
