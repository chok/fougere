import type { TargetLock } from '../../extension/TargetLock.js';
import type { StorageFactory } from '../../storage/StorageFactory.js';
import { MarkRows } from './MarkRows.js';
import { SharedLocks } from './SharedLocks.js';

/**
 * The marks of a source with no transaction: this process makes one wait for the other, and sees no other process.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export class ProcessMarks implements TargetLock {
  private readonly locks = new SharedLocks();

  private readonly marks: MarkRows;

  constructor(private readonly factory: StorageFactory) {
    this.marks = new MarkRows(factory);
  }

  whileNamed<R>(targets: readonly string[], write: (rows: StorageFactory, leaving: readonly string[]) => Promise<R>): Promise<R> {
    return this.locks.shared(targets, async () => {
      await this.marks.place(targets);
      const states = await this.marks.states(targets);

      return write(this.factory, targets.filter((target) => states.get(target) === 'gone'));
    });
  }

  whileLeaving<R>(targets: readonly string[], read: (rows: StorageFactory) => Promise<R>): Promise<R> {
    return this.locks.alone(targets, async () => {
      await this.marks.place(targets);
      const before = await this.marks.states(targets);
      for (const target of targets) await this.marks.set(target, 'gone');

      try {
        return await read(this.factory);
      } catch (refusal) {
        for (const [target, state] of before) await this.marks.set(target, state);
        throw refusal;
      }
    });
  }

  forget(targets: readonly string[]): Promise<void> {
    return this.marks.forget(targets);
  }
}
