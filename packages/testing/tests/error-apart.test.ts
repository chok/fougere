/** An error of the project is caught under its own class, whether its frond answers here or in another process. */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ConflictError } from '@fougere/core';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-error-apart');

describe.each([
  ['one process', false],
  ['two processes', true],
])('in %s', (_name, split) => {
  it('is an instance of its class for the frond that calls', async () => {
    await using app = await testApp({ root, split });

    expect(await app.call('cart.buy', { params: { show: 'Hamlet' } })).toBe(
      'waiting list: {"waiting":12}, SOLD_OUT, Hamlet is sold out',
    );
  });

  it('is not one of it when another was thrown', async () => {
    await using app = await testApp({ root, split });
    const refused = await app
      .call('cart.buy', { params: { show: 'Macbeth' } })
      .catch((error: unknown) => error);

    expect(refused).toBeInstanceOf(ConflictError);
    expect(refused).toMatchObject({
      code: 'CONFLICT',
      message: 'The box office is closed',
    });
  });
});
