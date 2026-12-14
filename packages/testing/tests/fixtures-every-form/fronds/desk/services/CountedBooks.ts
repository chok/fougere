import type { Facade } from '@fougere/core';
import type BookHandler from '@fronds/library/handlers/BookHandler.js';

/** Around the calls this frond makes to another frond's handler. */
export default class CountedBooks implements Partial<Facade<BookHandler>> {
  asked = 0;

  constructor(private inner: Facade<BookHandler>) {}

  async list(...args: Parameters<Facade<BookHandler>['list']>) {
    this.asked++;

    return this.inner.list(...args);
  }
}
