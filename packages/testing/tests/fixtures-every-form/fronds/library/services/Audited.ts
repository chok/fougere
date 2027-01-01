import type { Call, Dispatcher } from '@fougere/core';

/** Around every call of the frond. */
export default class Audited implements Partial<Dispatcher> {
  constructor(private inner: Dispatcher) {}

  dispatch(call: Call): Promise<unknown> {
    return this.inner.dispatch(call);
  }
}
