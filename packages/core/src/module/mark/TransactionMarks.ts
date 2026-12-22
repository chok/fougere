import type { TargetLock } from '../../extension/TargetLock.js';
import type { StorageFactory } from '../../storage/StorageFactory.js';
import { ErrorCode } from '../../wire/ErrorCode.js';
import { FougereError } from '../../wire/FougereError.js';
import { MarkRows, type MarkState } from './MarkRows.js';

/** Runs work in one transaction of the source, handed its rows bound to it. */
export type InTransaction = <R>(work: (rows: StorageFactory) => Promise<R>) => Promise<R>;

/** A mark was taken out between the moment it was placed and the moment it was locked. */
class MarkForgotten extends Error {}

/**
 * The marks of a source with transactions: the engine makes one wait for the other, on the row of the mark, across processes.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export class TransactionMarks implements TargetLock {
  private static readonly MAX_PLACINGS = 3;

  private readonly marks: MarkRows;

  constructor(private readonly inTransaction: InTransaction, factory: StorageFactory) {
    this.marks = new MarkRows(factory);
  }

  whileNamed<R>(targets: readonly string[], write: (rows: StorageFactory, leaving: readonly string[]) => Promise<R>): Promise<R> {
    return this.locking(targets, (state) => state, write);
  }

  whileLeaving<R>(targets: readonly string[], read: (rows: StorageFactory) => Promise<R>): Promise<R> {
    return this.locking(targets, () => 'gone', (rows) => read(rows));
  }

  forget(targets: readonly string[]): Promise<void> {
    return this.marks.forget(targets);
  }

  /** Placed outside the transaction, so a mark forgotten before it is locked is placed again. */
  private async locking<R>(
    targets: readonly string[],
    next: (state: MarkState) => MarkState,
    work: (rows: StorageFactory, leaving: readonly string[]) => Promise<R>,
  ): Promise<R> {
    for (let attempt = 1; ; attempt++) {
      await this.marks.place(targets);
      try {
        return await this.inTransaction(async (rows) => work(rows, await this.lock(new MarkRows(rows), targets, next)));
      } catch (stopped) {
        if (!(stopped instanceof MarkForgotten) || attempt === TransactionMarks.MAX_PLACINGS) throw stopped;
      }
    }
  }

  /** In one order for everyone, so two transactions sharing targets queue; answers the targets already leaving. */
  private async lock(marks: MarkRows, targets: readonly string[], next: (state: MarkState) => MarkState): Promise<string[]> {
    const leaving: string[] = [];
    for (const target of targets.toSorted()) {
      const was = await marks.change(target, next).catch((refusal: unknown) => this.refuseForgotten(refusal));
      if (was === 'gone') leaving.push(target);
    }

    return leaving;
  }

  private refuseForgotten(refusal: unknown): never {
    if (refusal instanceof FougereError && refusal.code === ErrorCode.NOT_FOUND) throw new MarkForgotten();
    throw refusal;
  }
}
