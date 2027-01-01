import { describe, expect, it } from 'vitest';
import {
  ConflictError,
  FougereError,
  PaymentRequiredError,
  PublicError,
  ServiceUnavailableError,
} from '@fougere/core';
import { statusOf } from '@fougere/http';

class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}

describe('statusOf', () => {
  it.each([
    [new ConflictError('taken'), 409],
    [new SoldOutError('no seat left'), 409],
    [new PaymentRequiredError('quota spent'), 402],
    [new ServiceUnavailableError('draining'), 503],
    [new PublicError('no'), 400],
    [new FougereError('a cable is missing'), 500],
    [new Error('plain'), 500],
    ['a string', 500],
  ])('answers %s with %i', (thrown, status) => {
    expect(statusOf(thrown)).toBe(status);
  });
});
