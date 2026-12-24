import type { Graph } from '@fougere/graph';
import type { OnDelete, SchemaView } from '@fougere/schema';
import type { Constraint } from '../../extension/Constraint.js';
import type { TargetLock } from '../../extension/TargetLock.js';
import type { Peer } from './Peer.js';
import type { Journal } from '../../wire/Journal.js';
import type { Storage } from '../../storage/Storage.js';

/**
 * Where an entity's rows are hosted, and what the host keeps — what a `ref()` asks the boot.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export interface RowHosts {
  /** False behind `remotes:`. */
  hostedHere(entity: string): boolean;
  /** The source `sources:` puts an entity's rows in — whichever process serves its frond. */
  sourceOf(entity: string): string | undefined;
  /** What makes a write and a release wait for each other in a source, absent where this process cannot reach its rows by its name. */
  lockIn(source: string): TargetLock | undefined;
  enforces(source: string, constraint: Constraint): boolean;
  /** Reads once, of each source, the references its tables keep. */
  readReferences(): Promise<void>;
  /** Whether the table of an entity keeps this reference, and does this of a deletion; true of a source nobody has read. */
  keepsReference(entity: string, field: string, onDelete: OnDelete): boolean;
  /** Resolved through a frond that declares the entity — the one whose view holds `field`, when it is named. */
  storageOf(entity: string, field?: string): Storage | undefined;
  /** Every entity of every frond — a row is named from wherever its namer was declared. */
  entities(): ReadonlyMap<string, SchemaView>;
  /** Every `ref()` among those entities, from the namer to the named, labelled by its field. */
  relations(): Graph;
  /** The process that HOLDS an entity's rows, when this one does not. */
  peerOf(entity: string): Peer | undefined;
  /** The other processes holding rows that may name an entity's. */
  peersNaming(entity: string): Promise<readonly Peer[]>;
  /** The journal a package registered, resolved per call — absent for what CARRIES one. */
  journal(entity: string): Journal | undefined;
}
