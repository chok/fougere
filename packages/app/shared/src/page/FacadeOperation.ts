import type { Answer, CallInputOf, FacadeName, FrondCall } from '@fougere/core/contract';
import { AppClient } from './AppClient.js';
import type { CallInput } from './CallInput.js';
import type { Fetcher } from './Fetcher.js';

/** One operation of a facade, as a page names it. */
export class FacadeOperation<
  Handler,
  Address extends string,
  Op extends keyof Handler & string,
> {
  readonly address: Address;

  constructor(
    facade: FacadeName<Handler, Address>,
    private readonly op: Op,
  ) {
    this.address = facade.address;
  }

  get call(): FrondCall {
    return { address: this.address, op: this.op };
  }

  /** The key of this read: two components asking the same thing share it. */
  key(input?: CallInputOf<Handler, Address, Op>): string {
    return `fougere:${this.address}.${this.op}:${JSON.stringify(input ?? {})}`;
  }

  async send(
    fetcher: Fetcher,
    input?: CallInputOf<Handler, Address, Op>,
  ): Promise<Answer<Handler, Op>> {
    return (await new AppClient(fetcher).send(
      this.call,
      input as CallInput | undefined,
    )) as Answer<Handler, Op>;
  }
}
