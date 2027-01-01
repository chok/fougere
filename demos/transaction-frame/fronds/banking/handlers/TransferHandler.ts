import type { Transaction } from '@fougere/core';
import { observe } from '../extensions/observe.js';
import type Account from '../entities/Account.js';
import type Ledger from '@fronds/accounting/entities/Ledger.js';

/**
 * Two fronds, one frame — and this file says nothing about either.
 *
 * `Storage<T>` is the port whose every gesture is ONE statement. `Transaction<[…]>` is
 * the port whose unit is a BLOCK: what the callback did happens entirely, or not at all.
 * Which realization backs it — the engine's transaction, or an unwind the frame replays
 * itself — is decided by `sources:` and announced at boot. Not here.
 */
export default class TransferHandler {
  constructor(private transaction: Transaction<[Account, Ledger]>) {}

  /** Move an amount, and write the line that says so. */
  async move(from: string, to: string, amount: number): Promise<{ ok: true }> {
    return this.transaction.run(async ([accounts, ledger]) => {
      await this.write(accounts, ledger, from, to, amount);

      return { ok: true as const };
    });
  }

  /**
   * The same three writes, and the network dying after the last one.
   *
   * `observe()` is the demo asking an OUTSIDE reader — its own connection — what it can
   * see at that moment. It is the one question the two realizations answer differently.
   */
  async moveAndFail(from: string, to: string, amount: number): Promise<never> {
    return this.transaction.run(async ([accounts, ledger]) => {
      await this.write(accounts, ledger, from, to, amount);
      const inside = await accounts.findById(from);
      throw new Error(
        `the confirmation service timed out\n` +
          `           inside the block, ada is ${inside!.balance} — and an outside reader sees ${await observe?.()}`,
      );
    });
  }

  /**
   * The validator refusing the LAST write — `balance` may not go below zero.
   *
   * The ordinary refusal, not a special case: the validator sits outside the recorder, so a
   * write the entity refuses never enters the journal, and what preceded it comes back
   * like anything else.
   */
  async transferOverdrawn(from: string, to: string): Promise<never> {
    return this.transaction.run(async ([accounts, ledger]) => {
      await ledger.create({ from, to, amount: 999, currency: 'EUR' });
      await accounts.update(from, { balance: -5 });
      throw new Error('unreachable — the validator refuses before this');
    });
  }

  private async write(
    accounts: any,
    ledger: any,
    from: string,
    to: string,
    amount: number,
  ): Promise<void> {
    const debited = await accounts.findById(from);
    const credited = await accounts.findById(to);
    if (!debited || !credited) throw new Error('no such account');

    await accounts.update(from, { balance: debited.balance - amount });
    await accounts.update(to, { balance: credited.balance + amount });
    await ledger.create({ from, to, amount, currency: 'EUR' });
  }
}
