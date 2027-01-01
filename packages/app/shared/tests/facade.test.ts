/**
 * What a page may name, and what it may not.
 *
 * The module the scan writes fills `FougereOperations` from outside; the augmentation below stands
 * in for it, so every claim here is read by the compiler `pnpm typecheck` runs — vitest erases
 * types without checking them, which is why `tsconfig.test.json` exists at all.
 */
import { describe, it, expect } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import { facade, facadeOf } from '../src/page/facade.js';
import { FacadeOperation } from '../src/page/FacadeOperation.js';
import type { Addresses, ErrorCode, Refused, RefusedError } from '@fougere/core/contract';

declare module '@fougere/core/contract' {
  interface FougereOperations {
    'order.quote': { kind: 'query'; errors: never };
    'order.ship': { kind: 'command'; errors: 'CONFLICT' | 'GONE' };
    'checkout.pay': { kind: 'command'; errors: 'BAD_REQUEST' };
  }
}

class Order extends entity({ id: primary(), reference: text() }) {}

type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** Only `true` is admitted, so a widened or narrowed answer fails where it is written. */
function exact<Holds extends true>(_holds: Holds): void {}

describe('the facades a page may name', () => {
  it('reads the addresses off the keys, and nothing else', () => {
    exact<Exact<Addresses, 'order' | 'checkout'>>(true);

    // @ts-expect-error — no facade of this app answers at 'ledger'.
    facade('ledger');
  });

  /**
   * What an operation refuses cannot be read from the handler's type: TypeScript records
   * nothing about what a function throws. It comes from the scan's walk, keyed by the pair.
   */
  it('narrows what one facade refuses, both halves together', () => {
    exact<Exact<Refused<'order', 'ship'>, 'CONFLICT' | 'GONE'>>(true);
    exact<Exact<RefusedError<'order', 'ship'>['code'], 'CONFLICT' | 'GONE'>>(true);
    exact<Exact<Refused<'checkout', 'pay'>, 'BAD_REQUEST'>>(true);

    // A facade this app does not serve answers every code, which is what a client had before
    // any of this existed.
    exact<Exact<Refused<'ledger', 'post'>, ErrorCode>>(true);
  });
});

describe('the two ways to write one address', () => {
  /**
   * 17 of the 41 handlers in this tree answer at an address no entity class carries. The class
   * was never the subject anyway — it is read for its name and nothing else.
   */
  it('takes the address itself from a facade with no class to name it', () => {
    expect(new FacadeOperation(facade('checkout'), 'pay').call).toEqual({
      address: 'checkout',
      op: 'pay',
    });
  });

  it('answers the same thing either way for a facade that has both', () => {
    expect(facadeOf(Order)).toEqual(facade('order'));
  });
});
