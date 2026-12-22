import { upperFirst } from '@fougere/schema';
import { StorageWrite } from '../../storage/StorageWrite.js';
import { refuseInFrame } from '../../slots.js';

/**
 * An entity's rows, refusing to write while a `Transaction` runs: what it writes then lands outside what it can take back.
 *
 * Documented: [write several rows as one](https://fougere.dev/docs/data/transaction).
 */
export class FrameGuard {
  constructor(private readonly entity: string) {}

  guard<T extends object>(storage: T): T {
    return StorageWrite.around(storage, async (write) => {
      refuseInFrame(
        `${this.entity}.${write.gesture}() does not go through what run() hands`,
        `Write with what run() hands, listing ${upperFirst(this.entity)} if it is not there, or do it after run() returns.`,
      );

      return write.land();
    });
  }
}
