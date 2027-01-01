import type { Transaction } from '@fougere/core';
import type Ledger from '../entities/Ledger.js';
import type RateCard from '../entities/RateCard.js';
import type RateMirror from '../services/RateMirror.js';

/** A mirror writes with rows of its own, so a frame refuses it: it could not take its pages back. */
export default class RefreshHandler {
  constructor(
    private transaction: Transaction<[RateCard, Ledger]>,
    private mirror: RateMirror,
  ) {}

  /** Pull the rates inside the frame — refused. */
  async syncAndFail(): Promise<never> {
    return this.transaction.run(async ([, ledger]) => {
      await this.mirror.refresh();
      await ledger.create({ id: 'sync', from: 'sync', to: 'sync', amount: 1 });
      throw new Error('boom');
    });
  }

  /** Pull the rates, then record the pull. */
  async sync(): Promise<{ written: number }> {
    const { written } = await this.mirror.refresh();
    await this.transaction.run(async ([, ledger]) =>
      ledger.create({ id: 'sync', from: 'sync', to: 'sync', amount: 1 }),
    );

    return { written };
  }

  /** Write a page of rates with what the frame hands, and fail after it. */
  async importAndFail(): Promise<never> {
    return this.transaction.run(async ([rates]) => {
      await rates.upsertAll([
        { code: 'EUR', rate: 9 },
        { code: 'GBP', rate: 3 },
      ]);
      throw new Error('boom');
    });
  }
}
