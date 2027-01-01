import { describe, expect, it } from 'vitest';
import { ConflictError, ErrorParser, FougereError } from '../src/index.js';

describe('a failure', () => {
  it('has an id, which what wraps it keeps', () => {
    const bug = FougereError.from(new TypeError('no such column'));

    expect(bug.trackingId).toMatch(/^[0-9a-f]{8}$/);
    expect(new FougereError('could not list', { cause: bug }).trackingId).toBe(
      bug.trackingId,
    );
    expect(new FougereError('no such column').trackingId).not.toBe(bug.trackingId);
    expect(new ConflictError('taken').trackingId).toMatch(/^[0-9a-f]{8}$/);
    expect(new ConflictError('cannot book', { cause: bug }).toJSON()).toMatchObject({
      code: 'CONFLICT',
      trackingId: bug.trackingId,
    });
  });

  it('comes from another process with its id, and no stack: the one of the parser says nothing', () => {
    const received = ErrorParser.parse({
      code: 'INTERNAL_ERROR',
      message: 'Internal error',
      trackingId: '3fa9c1d2',
    });

    expect(received.toJSON()).toMatchObject({ trackingId: '3fa9c1d2' });
    expect(received.stack).toBe('FougereError: Internal error');
  });
});
