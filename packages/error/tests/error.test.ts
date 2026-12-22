/**
 * One base class: who may read an error is its place in the tree, and what crosses a process is its
 * code and its family.
 */
import * as families from '../src/families.js';
import { describe, expect, it, vi } from 'vitest';
import { ConflictError, errorFrom, familyOf, FougereError, NotFoundError, OutageError, PublicError, ServiceUnavailableError } from '../src/index.js';

class SoldOutError extends ConflictError {
  override readonly code = 'SOLD_OUT';
}
class CardDeclinedError extends PublicError {
  override readonly code = 'CARD_DECLINED';
}
class DriverMissingError extends FougereError {
  override readonly code = 'driver-missing';
}

const crossed = (error: FougereError) => errorFrom(JSON.parse(JSON.stringify(error)));

describe('an error an app writes', () => {
  it('is what it extends, and says its own code', () => {
    const error = new SoldOutError('No seat left', { details: { waitingList: 12 } });

    expect([FougereError, PublicError, ConflictError, SoldOutError].every((one) => error instanceof one)).toBe(true);
    expect(error).not.toBeInstanceOf(NotFoundError);
    expect(error).toMatchObject({ code: 'SOLD_OUT', family: 'CONFLICT', name: 'ConflictError', details: { waitingList: 12 } });
  });

  it('keeps its code and its family across a process, where its class does not go', () => {
    const received = crossed(new SoldOutError('No seat left', { details: { waitingList: 12 } }).at('show', 'book'));

    expect(received).toBeInstanceOf(ConflictError);
    expect(received).toMatchObject({ code: 'SOLD_OUT', message: 'No seat left', address: 'show', operation: 'book', details: { waitingList: 12 } });
  });

  it('is a bad request to who knows nothing more, when it extends no family', () => {
    expect(new CardDeclinedError('Refused').family).toBe('BAD_REQUEST');
    expect(crossed(new CardDeclinedError('Refused'))).toMatchObject({ code: 'CARD_DECLINED', family: 'BAD_REQUEST' });
  });

  it('is for the developer when it extends the base', () => {
    expect(new DriverMissingError('pg is not installed')).not.toBeInstanceOf(PublicError);
  });
});

describe('the families', () => {
  it('are one per code, each found by it', () => {
    const codes = Object.values(families).map((Each) => new Each('').code);

    expect(codes).toHaveLength(21);
    for (const code of codes) expect(new (familyOf(code)!)('x')).toMatchObject({ code, family: code });
    expect(familyOf('INTERNAL_ERROR')).toBeUndefined();
  });

  it('tell an outage from a refusal', () => {
    expect(new ServiceUnavailableError('down')).toBeInstanceOf(OutageError);
    expect(new ConflictError('taken')).not.toBeInstanceOf(OutageError);
  });
});

describe('what arrives', () => {
  it('keeps the original code of a peer that names no family', () => {
    expect(errorFrom({ code: 'MADE_UP', message: 'weird' })).toMatchObject({ code: 'INTERNAL_ERROR', details: { originalCode: 'MADE_UP' } });
  });

  it('stays readable when the family is newer than this copy', () => {
    const error = errorFrom({ code: 'TEAPOT_EMPTY', family: 'TEAPOT', message: 'no tea' });

    expect(error).toBeInstanceOf(PublicError);
    expect(error.code).toBe('TEAPOT_EMPTY');
  });

  it('survives anything', () => {
    expect(errorFrom('not an object')).toMatchObject({ code: 'INTERNAL_ERROR', message: 'Unknown error' });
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
