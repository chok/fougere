import type { Storage } from '@fougere/core';

type Handing = {
  run<Answered>(
    work: (storages: readonly Storage[]) => Promise<Answered>,
  ): Promise<Answered>;
};

/** Asks for the transaction the auth writes in, since a class of the frond is what a transaction is handed to. */
export class AuthRows {
  /** Written, since a bundler renames the class. */
  static readonly KEY = 'AuthRows';

  constructor(readonly transaction: Handing) {}
}
