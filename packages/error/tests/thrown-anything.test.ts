import { describe, expect, it } from 'vitest';
import { FougereError } from '../src/index.js';

describe('an error made of anything thrown', () => {
  it.each<[string, unknown]>([
    ['a text', 'boom'],
    ['nothing', undefined],
    ['null', null],
    ['a symbol', Symbol('boom')],
  ])('%s', (_kind, thrown) => {
    const error = FougereError.from(thrown);
    expect(error).toBeInstanceOf(FougereError);
    expect(typeof error.message).toBe('string');
  });
});
