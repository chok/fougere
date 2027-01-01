import { lowerFirst } from '@fougere/schema';
import type { FrondCall } from './FrondCall.js';
import { Invocation } from './Invocation.js';
import type { InvocationContext } from './InvocationContext.js';

/**
 * A call and what it is handed, from a facade or a class and a verb, or from a raw address.
 * Ex: `new CallValue(Post, 'list', { query }).call` is `{ address: 'post', op: 'list' }`.
 */
export class CallValue {
  readonly call: FrondCall;

  readonly invocation: InvocationContext;

  constructor(
    target: { name: string } | { address: string } | FrondCall,
    opOrInput?: string | Partial<InvocationContext>,
    input?: Partial<InvocationContext>,
  ) {
    const isVerb = typeof opOrInput === 'string';
    this.call = isVerb
      ? {
          address: 'address' in target ? target.address : lowerFirst(target.name),
          op: opOrInput,
        }
      : (target as FrondCall);
    this.invocation = Invocation.from(isVerb ? input : opOrInput);
  }
}
