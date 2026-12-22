import { upperFirst } from '@fougere/schema';
import { binding, refuseInTransaction } from '../../slots.js';
import { StorageWrite } from '../../storage/StorageWrite.js';

/**
 * An entity's rows, refusing while a `Transaction` runs to write by any other way than what `run()` hands: who takes part is read where it is called.
 *
 * Documented: [write several rows as one](https://fougere.dev/docs/data/transaction).
 */
export class FrameGuard {
  constructor(private readonly entity: string) {}

  guard<T extends object>(storage: T): T {
    return StorageWrite.around(storage, async (write) => {
      if (!binding.isHanded(this.entity)) {
        refuseInTransaction(
          `${this.entity}.${write.gesture}() does not go through what run() hands`,
          `Write with what run() hands, listing ${upperFirst(this.entity)} if it is not there, or do it after run() returns.`,
        );
      }

      return write.land();
    });
  }
}
