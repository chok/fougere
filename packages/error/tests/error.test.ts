/**
 * One base class: who may read an error is its place in the tree, and what crosses a process is its
 * code and its kind.
 */
import * as publicErrors from '../src/public/index.js';
import { describe, expect, it } from 'vitest';
import {
  ConflictError,
  ErrorParser,
  FougereError,
  NotFoundError,
  OutageError,
  PublicError,
  ServiceUnavailableError,
} from '../src/index.js';

class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}
class CardDeclinedError extends PublicError {
  static override readonly code = 'CARD_DECLINED';
}
class DriverMissingError extends FougereError {
  static override readonly code = 'DRIVER_MISSING';
}

const crossed = (error: FougereError) =>
  ErrorParser.parse(JSON.parse(JSON.stringify(error)));

describe('an error an app writes', () => {
  it('is what it extends, and says its own code', () => {
    const error = new SoldOutError('No seat left', { details: { waitingList: 12 } });

    expect(
      [FougereError, PublicError, ConflictError, SoldOutError].every(
        (one) => error instanceof one,
      ),
    ).toBe(true);
    expect(error).not.toBeInstanceOf(NotFoundError);
    expect(error).toMatchObject({
      code: 'SOLD_OUT',
      kind: 'CONFLICT',
      name: 'SoldOutError',
      details: { waitingList: 12 },
    });
  });

  it('keeps its code and its kind across a process, where its class does not go', () => {
    const received = crossed(
      new SoldOutError('No seat left', { details: { waitingList: 12 } }).at(
        'show',
        'book',
      ),
    );

    expect(received).toBeInstanceOf(ConflictError);
    expect(received).toMatchObject({
      code: 'SOLD_OUT',
      message: 'No seat left',
      address: 'show',
      operation: 'book',
      details: { waitingList: 12 },
    });
  });

  it('is a bad request to who knows nothing more, when it extends no kind', () => {
    expect(new CardDeclinedError('Refused').kind).toBe('BAD_REQUEST');
    expect(crossed(new CardDeclinedError('Refused'))).toMatchObject({
      code: 'CARD_DECLINED',
      kind: 'BAD_REQUEST',
    });
  });

  it('says a kind that exists', () => {
    // @ts-expect-error -- no kind of error is named so
    class TeapotError extends PublicError {
      static override readonly kind = 'TEAPOT';
    }

    expect(TeapotError.kind).toBe('TEAPOT');
  });

  it('is for the developer when it extends the base', () => {
    const error = new DriverMissingError('pg is not installed');

    expect(error).not.toBeInstanceOf(PublicError);
    expect(error.kind).toBe('INTERNAL_ERROR');
    expect(crossed(error)).not.toBeInstanceOf(PublicError);
    expect(crossed(error)).toMatchObject({
      code: 'DRIVER_MISSING',
      kind: 'INTERNAL_ERROR',
    });
  });
});

describe('the kinds', () => {
  it('are stated once, by their class, and found again on arrival', () => {
    const all = Object.values(publicErrors);

    expect(new Set(all.map((Each) => Each.kind)).size).toBe(21);
    for (const Each of all) {
      expect(new Each('x')).toMatchObject({
        code: Each.kind,
        kind: Each.kind,
        name: Each.name,
      });
      expect(crossed(new Each('x'))).toBeInstanceOf(Each);
    }
  });

  it('tell an outage from a refusal', () => {
    expect(new ServiceUnavailableError('down')).toBeInstanceOf(OutageError);
    expect(new ConflictError('taken')).not.toBeInstanceOf(OutageError);
    expect(
      [
        new ConflictError('taken'),
        new ServiceUnavailableError('down'),
        new FougereError('bug'),
      ].map((one) => one.isRefusal()),
    ).toEqual([true, false, false]);
  });
});

describe('any thrown value', () => {
  it('is itself when it is a FougereError, and a bug holding it otherwise', () => {
    const [refusal, bug] = [
      new SoldOutError('No seat left'),
      new TypeError('x is undefined'),
    ];

    expect(FougereError.from(refusal)).toBe(refusal);
    expect(FougereError.from(bug)).toMatchObject({
      code: 'INTERNAL_ERROR',
      name: 'TypeError',
      message: 'x is undefined',
      stack: bug.stack,
      cause: bug,
    });
    expect(
      [refusal, bug, 'boom', undefined].map((one) => FougereError.from(one).isRefusal()),
    ).toEqual([true, false, false, false]);
  });
});

describe('what arrives', () => {
  it('keeps the original code of a peer that names no kind', () => {
    expect(ErrorParser.parse({ code: 'MADE_UP', message: 'weird' })).toMatchObject({
      code: 'INTERNAL_ERROR',
      details: { originalCode: 'MADE_UP' },
    });
  });

  it('stays readable when the kind is newer than this copy', () => {
    const error = ErrorParser.parse({
      code: 'TEAPOT_EMPTY',
      kind: 'TEAPOT',
      message: 'no tea',
    });

    expect(error).toBeInstanceOf(PublicError);
    expect(error.code).toBe('TEAPOT_EMPTY');
  });

  it('has an object for details, and keeps what is not one under `received`', () => {
    const detailsOf = (details: unknown) =>
      ErrorParser.parse({ code: 'CONFLICT', message: 'taken', details }).details;

    expect(detailsOf({ reason: 'held' })).toEqual({ reason: 'held' });
    expect(detailsOf(['held'])).toEqual({ received: ['held'] });
    expect(detailsOf('held')).toEqual({ received: 'held' });
    expect(detailsOf(null)).toBeUndefined();
  });

  it('keeps as text what is not one', () => {
    expect(ErrorParser.parse({ code: 404, message: 'nope' })).toMatchObject({
      code: 'INTERNAL_ERROR',
      details: { originalCode: '404' },
    });
    expect(
      ErrorParser.parse({
        code: 'CONFLICT',
        message: { reason: 'taken' },
        trackingId: 123,
        address: null,
      }),
    ).toMatchObject({
      code: 'CONFLICT',
      message: '{"reason":"taken"}',
      trackingId: '123',
      address: undefined,
    });
  });

  it('survives anything', () => {
    expect(ErrorParser.parse('502 Bad Gateway')).toMatchObject({
      code: 'INTERNAL_ERROR',
      message: 'Received something that is not an error',
      details: { received: '502 Bad Gateway' },
    });
    expect(ErrorParser.parse(undefined)).toMatchObject({ code: 'INTERNAL_ERROR' });
  });
});
