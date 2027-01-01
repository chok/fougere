import type { Call, Dispatcher } from '@fougere/core';
import type BookHandler from '../handlers/BookHandler.js';

/** Around the calls of one handler. */
export default class AuditedBooks implements Partial<Dispatcher<BookHandler>> {
  constructor(private inner: Dispatcher<BookHandler>) {}

  dispatch(call: Call): Promise<unknown> {
    return this.inner.dispatch(call);
  }
}
