import type { Transaction } from '@fougere/core';
import type Item from '../entities/Item.js';
import type LineRepository from '../services/LineRepository.js';

/** The frame lists a repository among its entities. */
export default class OrderHandler {
  constructor(private transaction: Transaction<[Item, LineRepository]>) {}

  /** Open an order. */
  async open(): Promise<{ ok: true }> {
    return this.transaction.run(async () => ({ ok: true as const }));
  }
}
