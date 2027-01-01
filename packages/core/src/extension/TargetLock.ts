import type { EntityEntry } from '../descriptor/EntityEntry.js';
import type { StorageFactory } from '../storage/StorageFactory.js';
import type { SourceRouting } from './SourceRouting.js';

/**
 * What makes a write naming a row and the release of that row wait for each other, when no engine sees both.
 * It is asked of the source that names the rows; a target is written `user#ada`.
 */
export interface TargetLock {
  /** Runs `write` while none of these targets can start leaving, handed the ones already on their way out. */
  whileReferencing<R>(
    targets: readonly string[],
    write: (rows: StorageFactory, leaving: readonly string[]) => Promise<R>,
  ): Promise<R>;
  /** Runs `read` while no write can name these targets, which are leaving from then on; if it throws they are not. */
  whileDeleting<R>(
    targets: readonly string[],
    read: (rows: StorageFactory) => Promise<R>,
  ): Promise<R>;
  /** The release of these targets is over: a row may take their key again. */
  forget(targets: readonly string[]): Promise<void>;
}

/**
 * What an extension brings to arbitrate a `ref()` across two sources.
 * Ex: `lock()` of `@fougere/lock`.
 */
export interface TargetLocks {
  /** What it writes down, a table of every source whose rows name some of another. */
  table: Pick<EntityEntry, 'name' | 'entityClass'>;
  /** The lock of each source of an app, `undefined` where this process cannot reach it by its name. */
  open(sources: SourceRouting): { in(source: string): TargetLock | undefined };
}
