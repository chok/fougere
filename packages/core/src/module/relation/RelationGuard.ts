import { ValidationFailedError } from '@fougere/error';
import type { RelationCheck } from './RelationCheck.js';
import { binding } from '../../slots.js';
import { BrokenReferenceError } from '../../storage/BrokenReferenceError.js';
import { StorageWrite } from '../../storage/StorageWrite.js';
import { Release, type Releasing } from './Release.js';
import { targetOf } from './targetOf.js';

/** Runs a write while none of the targets it names can leave, the rows it reaches bound to that lock. */
export type Holding = <R>(
  targets: readonly string[],
  write: () => Promise<R>,
) => Promise<R>;

/** What a `ref()` asks of a storage: its targets read before a write lands, and what names a row released before the row goes. */
export class RelationGuard {
  constructor(
    private readonly entity: string,
    private readonly relations: readonly RelationCheck[] = [],
    private readonly releasing?: Releasing,
    private readonly holding?: Holding,
  ) {}

  guard<T extends object>(storage: T): T {
    if (this.relations.length === 0 && !this.releasing) return storage;
    if (!StorageWrite.isWritable(storage)) return storage;

    return StorageWrite.around(storage, async (write) => {
      await this.releasing?.ready?.();

      return write.gesture === 'delete' ? this.release(write) : this.landing(write);
    });
  }

  /** Those no foreign key keeps, so somebody has to. */
  private get unkept(): readonly RelationCheck[] {
    return this.relations.filter((relation) => !relation.isKept?.());
  }

  private async release(write: StorageWrite): Promise<unknown> {
    const id = write.args[0];
    if (!this.releasing || Release.isRunning(this.entity, id)) return write.land();

    let gone: unknown = false;
    await new Release(this.releasing, this.entity, id).run(async () => {
      gone = await write.land();
    });

    return gone;
  }

  private async landing(write: StorageWrite): Promise<unknown> {
    if (write.isComputed)
      return write
        .checkingComputed((row) => this.refuseMissing(this.unkept, [row], write.gesture))
        .land();

    const land = async () => {
      await this.refuseMissing(this.unkept, write.rows, write.gesture);

      return this.explaining(write);
    };
    const targets = this.lockedTargetsOf(write.rows);
    if (!this.holding || targets.length === 0 || binding.current()) return land();

    return this.holding(targets, land);
  }

  /** A foreign key refuses without a name; what it refused is read outside the transaction it ended. */
  private async explaining(write: StorageWrite): Promise<unknown> {
    try {
      return await write.land();
    } catch (failure) {
      if (!(failure instanceof BrokenReferenceError) || binding.current()) throw failure;
      const refusal = await this.refuseMissing(
        this.relations,
        write.rows,
        write.gesture,
      ).catch((said: unknown) => said);
      throw refusal instanceof ValidationFailedError ? refusal : failure;
    }
  }

  private lockedTargetsOf(rows: readonly Record<string, unknown>[]): string[] {
    const targets = this.relations
      .filter((relation) => relation.isLocked)
      .flatMap((relation) =>
        rows
          .map((row) => row[relation.field])
          .filter((key) => key !== undefined && key !== null)
          .map((key) => targetOf(relation.target, key)),
      );

    return [...new Set(targets)];
  }

  private async refuseMissing(
    relations: readonly RelationCheck[],
    rows: readonly Record<string, unknown>[],
    operation: string,
  ): Promise<void> {
    if (relations.length === 0) return;

    const refused = await Promise.all(
      relations.map(async (relation) => {
        const keys = [
          ...new Set(
            rows
              .map((row) => row[relation.field])
              .filter((key) => key !== undefined && key !== null),
          ),
        ];
        if (keys.length === 0) return [];
        const missing = await relation.missing(keys);

        return missing.map((key) => ({
          path: [relation.field],
          message: `${JSON.stringify(key)} — no ${relation.target} holds it`,
        }));
      }),
    );

    const errors = refused.flat();
    if (errors.length === 0) return;

    throw new ValidationFailedError(
      `${this.entity}.${operation} names rows that do not exist: ${errors.map(({ path: [field], message }) => `${field} ${message}`).join(', ')}`,
      { details: { errors } },
    );
  }
}
