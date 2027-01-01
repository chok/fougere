import type { OnDelete } from '@fougere/schema';
import type { SourceView } from './SourceView.js';
import type { Constraint } from './Constraint.js';
import type { StorageFactory } from '../storage/StorageFactory.js';

/** Where each entity's rows live, and what the source holding them can do. */
export interface SourceRouting {
  /** The source an entity's rows live in. */
  sourceOf?: (entityName: string) => string | undefined;
  /** The rows of one source by its name, whichever entity they belong to. */
  factoryIn?: (source: string) => StorageFactory | undefined;
  /** Whether that source hands out a transaction. */
  transacts?: (source: string) => boolean;
  /** Whether that source refuses a constraint at the rows. */
  enforces?: (source: string, constraint: Constraint) => boolean;
  /** The references the tables of that source keep, `undefined` when it cannot say. */
  references?: (
    source: string,
    view: SourceView,
  ) => Promise<ReadonlyMap<string, OnDelete> | undefined>;
  /** Runs `fn` inside one transaction of that source, with a storage factory bound to it. */
  transacted?: <R>(
    source: string,
    fn: (storageFactory: StorageFactory) => Promise<R>,
  ) => Promise<R>;
}
