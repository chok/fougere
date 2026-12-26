import type { Event } from '@fougere/core';
import type Account from '../entities/Account.js';
import type Receipt from '../entities/Receipt.js';

export default class ListenerHandler {
  async heardOne(event: Event<Receipt>): Promise<void> {}

  async heardTwo(event: Event<Account | Receipt>): Promise<void> {}
}
