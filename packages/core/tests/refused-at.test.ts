import { describe, it, expect } from 'vitest';
import {
  createApp,
  createLocalRunner,
  frond,
  FougereError,
  UnprocessableEntityError,
  NotFoundError,
} from '../src/index.js';
import { Invocation } from '../src/wire/Invocation.js';
import { op } from './contract.js';

class CheckoutHandler {
  async pay(): Promise<never> {
    throw new UnprocessableEntityError('Nothing to pay');
  }
}

const fronds = [
  frond('shop', {
    handlers: [
      {
        ctor: CheckoutHandler,
        operations: { pay: op({ description: 'Charge the cart.' }) },
      },
    ],
  }),
];

describe('a refusal names where it happened', () => {
  it('is addressed by the facade it crosses, not by the thrower', async () => {
    await using app = await createApp({ fronds });

    await expect(
      createLocalRunner(app)({ address: 'checkout', op: 'pay' }, Invocation.empty),
    ).rejects.toMatchObject({
      code: 'UNPROCESSABLE_ENTITY',
      address: 'checkout',
      operation: 'pay',
    });
  });

  it('is addressed before a middleware reads it', async () => {
    await using app = await createApp({ fronds });
    const seen: (string | undefined)[] = [];
    app.use('checkout', (_context, next) =>
      next().catch((error: FougereError) => {
        seen.push(error.address);
        throw error;
      }),
    );

    await createLocalRunner(app)(
      { address: 'checkout', op: 'pay' },
      Invocation.empty,
    ).catch(() => undefined);

    expect(seen).toEqual(['checkout']);
  });

  it('keeps the address a deeper facade wrote', () => {
    const refused = new NotFoundError('no such product')
      .at('product', 'findById')
      .at('cart', 'add');

    expect(refused).toMatchObject({ address: 'product', operation: 'findById' });
  });
});
