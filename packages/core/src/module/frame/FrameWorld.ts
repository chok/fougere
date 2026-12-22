import type { SchemaView } from '@fougere/schema';
import type { Logger } from '../../builtin/Logger.js';
import type { Frond } from '../../descriptor/Frond.js';
import type { Fronds } from '../../descriptor/Fronds.js';
import type { Storage } from '../../storage/Storage.js';
import type { StorageFactory } from '../../storage/StorageFactory.js';

/** An entity a `Transaction` lists, as the frond holding its rows declares it. */
export interface FrameMember {
  name: string;
  schema: SchemaView;
  frond: string;
}

/** Everything the boot knows that a frame needs. */
export interface FrameWorld {
  /** The frond whose classes ask for the frame. */
  opener: Frond;
  fronds: Fronds;
  /** Every table, all its views together — what a deletion reads, and a member no view of the opener names. */
  entityByName: ReadonlyMap<string, SchemaView>;
  frondOf: ReadonlyMap<string, string>;
  storageFactory?: StorageFactory;
  sourceOf?: (entityName: string) => string | undefined;
  /** Whether that source hands a transaction out — asked before the frame is built, not at the call. */
  transacts?: (source: string) => boolean;
  transacted?: <R>(source: string, fn: (storageFactory: StorageFactory) => Promise<R>) => Promise<R>;
  /** A member's rows as its own frond hands them out — its links, then the guards. */
  rowsOf: (member: FrameMember, realization: Storage) => Storage;
  log: Logger;
}
