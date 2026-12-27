/**
 * One base class: who may read an error is its place in the tree, and what crosses a process is its
 * code and its kind.
 */
import * as publicErrors from '../src/public/index.js';
import { describe, expect, it, vi } from 'vitest';
import { ConflictError, ErrorParser, FougereError, NotFoundError, OutageError, PublicError, ServiceUnavailableError } from '../src/index.js';

class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}
class CardDeclinedError extends PublicError {
  static override readonly code = 'CARD_DECLINED';
}
class DriverMissingError extends FougereError {
  static override readonly code = 'driver-missing';
}

const crossed = (error: FougereError) => ErrorParser.parse(JSON.parse(JSON.stringify(error)));

describe('an error an app writes', () => {
  it('is what it extends, and says its own code', () => {
    const error = new SoldOutError('No seat left', { details: { waitingList: 12 } });

    expect([FougereError, PublicError, ConflictError, SoldOutError].every((one) => error instanceof one)).toBe(true);
    expect(error).not.toBeInstanceOf(NotFoundError);
    expect(error).toMatchObject({ code: 'SOLD_OUT', kind: 'CONFLICT', name: 'ConflictError', details: { waitingList: 12 } });
  });

  it('keeps its code and its kind across a process, where its class does not go', () => {
    const received = crossed(new SoldOutError('No seat left', { details: { waitingList: 12 } }).at('show', 'book'));

    expect(received).toBeInstanceOf(ConflictError);
    expect(received).toMatchObject({ code: 'SOLD_OUT', message: 'No seat left', address: 'show', operation: 'book', details: { waitingList: 12 } });
  });

  it('is a bad request to who knows nothing more, when it extends no kind', () => {
    expect(new CardDeclinedError('Refused').kind).toBe('BAD_REQUEST');
    expect(crossed(new CardDeclinedError('Refused'))).toMatchObject({ code: 'CARD_DECLINED', kind: 'BAD_REQUEST' });
  });

  it('says a kind that exists', () => {
    // @ts-expect-error -- no kind of error is named so
    class TeapotError extends PublicError {
      static override readonly kind = 'TEAPOT';
    }

    expect(TeapotError.kind).toBe('TEAPOT');
  });

  it('is for the developer when it extends the base', () => {
    expect(new DriverMissingError('pg is not installed')).not.toBeInstanceOf(PublicError);
  });
});

describe('the kinds', () => {
  it('are stated once, by their class, and found again on arrival', () => {
    const all = Object.values(publicErrors);

    expect(new Set(all.map((Each) => Each.kind)).size).toBe(21);
    for (const Each of all) {
      expect(new Each('x')).toMatchObject({ code: Each.kind, kind: Each.kind, name: Each.name });
      expect(crossed(new Each('x'))).toBeInstanceOf(Each);
    }
  });

  it('tell an outage from a refusal', () => {
    expect(new ServiceUnavailableError('down')).toBeInstanceOf(OutageError);
    expect(new ConflictError('taken')).not.toBeInstanceOf(OutageError);
  });
});

describe('what arrives', () => {
  it('keeps the original code of a peer that names no kind', () => {
    expect(ErrorParser.parse({ code: 'MADE_UP', message: 'weird' })).toMatchObject({ code: 'INTERNAL_ERROR', details: { originalCode: 'MADE_UP' } });
  });

  it('stays readable when the kind is newer than this copy', () => {
    const error = ErrorParser.parse({ code: 'TEAPOT_EMPTY', kind: 'TEAPOT', message: 'no tea' });

    expect(error).toBeInstanceOf(PublicError);
    expect(error.code).toBe('TEAPOT_EMPTY');
  });

  it('survives anything', () => {
    expect(ErrorParser.parse('not an object')).toMatchObject({ code: 'INTERNAL_ERROR', message: 'Unknown error' });
  });
});

it('is recognized across two copies of this package', async () => {
  vi.resetModules();
  const copy = await import('../src/index.js');

  expect(copy.ConflictError).not.toBe(ConflictError);
  expect(new copy.ConflictError('x')).toBeInstanceOf(ConflictError);
  expect(new copy.ConflictError('x')).toBeInstanceOf(PublicError);
  expect(new copy.ConflictError('x')).not.toBeInstanceOf(SoldOutError);
  expect(new copy.NotFoundError('x')).not.toBeInstanceOf(ConflictError);
  expect(new Error('x')).not.toBeInstanceOf(FougereError);
});
