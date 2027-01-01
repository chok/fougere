import type { Transaction } from '@fougere/core';
import type Account from '../entities/Account.js';

/** A member that is neither an entity nor a class of this frond — a typo, and nothing else. */
export default class TypoHandler {
  constructor(private transaction: Transaction<[Account, Ledgre]>) {}

  /** Never reached. */
  async move(): Promise<void> {
    await this.transaction.run(async () => undefined);
  }
}

/** Declared so the file compiles, and NAMED so the refusal can quote what was written. */
interface Ledgre {
  readonly notAnEntity: true;
}
