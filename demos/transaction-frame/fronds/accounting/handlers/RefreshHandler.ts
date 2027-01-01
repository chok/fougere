import type { Transaction } from '@fougere/core';
import type Ledger from '../entities/Ledger.js';
import type RateCard from '../entities/RateCard.js';
import type RateMirror from '../services/RateMirror.js';

/**
 * A mirror writes its pages with rows of its own, so a frame refuses it: it could not take them back.
 * Pages written with what `run()` hands are taken back, an overwritten rate restored rather than deleted.
 */
export default class RefreshHandler {
  constructor(
    private transaction: Transaction<[RateCard, Ledger]>,
    private mirror: RateMirror,
  ) {}

  /** Pull the rates inside the frame — refused before a page lands. */
  async syncInside(): Promise<never> {
    return this.transaction.run(async ([, ledger]) => {
      await this.mirror.refresh();
      await ledger.create({
        id: `sync-${Date.now()}`,
        from: 'sync',
        to: 'sync',
        amount: 0,
        currency: 'EUR',
      });
      throw new Error('never reached');
    });
  }

  /** Write a page of rates with what the frame hands, record it, and fail after both. */
  async importAndFail(): Promise<never> {
    return this.transaction.run(async ([rates, ledger]) => {
      await rates.upsertAll([
        { code: 'EUR', rate: 0.9 },
        { code: 'USD', rate: 1.09 },
      ]);
      await ledger.create({
        id: `import-${Date.now()}`,
        from: 'import',
        to: 'import',
        amount: 0,
        currency: 'EUR',
      });
      const inside = (await rates.list())
        .map((rate: { code: string; rate: number }) => `${rate.code}=${rate.rate}`)
        .sort()
        .join(' ');
      throw new Error(
        `the partner closed the connection mid-import\n           inside the block: ${inside}`,
      );
    });
  }
}
