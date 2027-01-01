/** An error, as it is answered, is an entity: judged, published and kept like any other. */
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemorySource } from '@fougere/adapter-memory';
import { openApiOf } from '@fougere/adapter-rest';
import {
  ConflictError,
  ErrorRecord,
  FougereError,
  toPublicError,
  ValidationFailedError,
} from '@fougere/core';
import { testApp } from '../src/index.js';

class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}

const soldOut = () =>
  new SoldOutError('No seat left', {
    details: { waitingList: 12 },
    address: 'show',
    operation: 'book',
  });

afterEach(() => vi.restoreAllMocks());

describe('ErrorRecord', () => {
  it.each([
    ['a refusal of the app', soldOut()],
    [
      'a refused input',
      new ValidationFailedError('title: Required', {
        details: { errors: [{ path: ['title'], message: 'Required' }] },
      }),
    ],
    ['a private error', new FougereError('/etc/seats.json does not exist')],
    ['a bug', new TypeError('x is undefined')],
    ['something that is not an error', 'boom'],
  ])('holds what is answered of %s', (_what, thrown) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const answered = JSON.parse(JSON.stringify(toPublicError(thrown)));

    expect(ErrorRecord.validate(answered)).toEqual({ success: true, data: answered });
  });

  it('is what OpenAPI publishes, every field of an answer described', async () => {
    const app = await testApp({
      root: join(import.meta.dirname, 'fixtures'),
      fronds: ['press'],
    });
    const { ErrorRecord: published } = openApiOf(app).components.schemas as Record<
      string,
      { properties: object }
    >;
    await app.dispose();

    expect(Object.keys(published!.properties).sort()).toEqual(
      Object.keys(toPublicError(soldOut())).sort(),
    );
  });

  it('is kept like any row, and found by its trackingId', async () => {
    const errors = createMemorySource().storageFactory(
      ErrorRecord as never,
      'errorRecord',
    );
    const answered = toPublicError(soldOut());
    await errors.create(answered as never);
    await errors.create(toPublicError(soldOut()) as never);

    expect(
      await errors.findBy({ trackingId: answered.trackingId } as never),
    ).toMatchObject(answered);
  });
});
