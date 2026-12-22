import { ValidationFailedError } from '@fougere/error';
import type { RelationCheck } from './RelationCheck.js';
import { binding } from '../../slots.js';
import { StorageWrite } from '../../storage/StorageWrite.js';
import { Release, type Releasing } from './Release.js';
import { targetOf } from './targetOf.js';

/** Runs a write while none of the targets it names can leave, the rows it reaches bound to that lock. */
export type Holding = <R>(targets: readonly string[], write: () => Promise<R>) => Promise<R>;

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

    return StorageWrite.around(storage, (write) => (write.gesture === 'delete' ? this.release(write) : this.landing(write)));
  }

  private async release(write: StorageWrite): Promise<unknown> {
    const id = write.args[0] as string;
    if (!this.releasing || Release.isRunning(this.entity, id)) return write.land();

    let gone: unknown = false;
    await new Release(this.releasing, this.entity, id).run(async () => { gone = await write.land(); });

    return gone;
  }

  private async landing(write: StorageWrite): Promise<unknown> {
    if (write.isComputed) return write.checkingComputed((row) => this.refuseMissing([row], write.gesture)).land();

    const land = async () => {
      await this.refuseMissing(write.rows, write.gesture);

      return write.land();
    };
    const targets = this.lockedTargetsOf(write.rows);
    if (!this.holding || targets.length === 0 || binding.current()) return land();

    return this.holding(targets, land);
  }

  private lockedTargetsOf(rows: readonly Record<string, unknown>[]): string[] {
    const targets = this.relations.filter((relation) => relation.isLocked).flatMap((relation) => rows
      .map((row) => row[relation.field])
      .filter((key) => key !== undefined && key !== null)
      .map((key) => targetOf(relation.target, key)));

    return [...new Set(targets)];
  }

  private async refuseMissing(rows: readonly Record<string, unknown>[], operation: string): Promise<void> {
    if (this.relations.length === 0) return;

    const refused = await Promise.all(this.relations.map(async (relation) => {
      const keys = [...new Set(
        rows.map((row) => row[relation.field]).filter((key) => key !== undefined && key !== null),
      )];
      if (keys.length === 0) return [];
      const missing = await relation.missing(keys);

      return missing.map((key) => `${relation.field} ${JSON.stringify(key)} — no ${relation.target} holds it`);
    }));

    const errors = refused.flat();
    if (errors.length === 0) return;

    throw new ValidationFailedError(
      `${this.entity}.${operation} names rows that do not exist: ${errors.join(', ')}`,
      { details: errors },
    );
  }
}
