import { Invocation } from './Invocation.js';
import type { InvocationContext } from './InvocationContext.js';
import type { RouteAddress } from './RouteAddress.js';

/** One normalized request, frozen: where it goes and what the caller supplied. */
export class Call {
  readonly address: RouteAddress;
  readonly invocation: Invocation;

  constructor(address: RouteAddress, invocation?: Partial<InvocationContext>) {
    this.address = address;
    this.invocation = Invocation.from(invocation);
    Object.freeze(this);
  }
}
