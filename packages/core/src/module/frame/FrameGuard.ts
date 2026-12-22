import { upperFirst } from '@fougere/schema';
import { refuseInFrame } from '../../slots.js';

/**
 * An entity's rows, refusing to write while a `Transaction` runs: what it writes then lands outside what it can take back.
 *
 * Documented: [write several rows as one](https://fougere.dev/docs/data/transaction).
 */
export class FrameGuard {
  private static readonly WRITES = ['create', 'createAll', 'update', 'updateByKeys', 'upsert', 'upsertAll', 'delete'];

  constructor(private readonly entity: string) {}

  guard<T extends object>(storage: T): T {
    const guarded = Object.create(storage) as Record<string, unknown>;
    for (const gesture of FrameGuard.WRITES) {
      const write = (storage as Record<string, unknown>)[gesture];
      if (typeof write === 'function') guarded[gesture] = this.outsideFrame(gesture, write as (...args: unknown[]) => unknown);
    }

    return guarded as T;
  }

  private outsideFrame(gesture: string, write: (...args: unknown[]) => unknown) {
    const { entity } = this;

    return function (this: unknown, ...args: unknown[]) {
      refuseInFrame(
        `${entity}.${gesture}() does not go through what run() hands`,
        `Write with what run() hands, listing ${upperFirst(entity)} if it is not there, or do it after run() returns.`,
      );

      return write.apply(this, args);
    };
  }
}
