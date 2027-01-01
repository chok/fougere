import type { Subject } from './Subject.js';
import type { DeclaredAnswer } from './DeclaredAnswer.js';
import type { CollectorEntry } from './CollectorEntry.js';
import type { PresenterFieldMeta } from './PresenterFieldMeta.js';

/** A class of `services/`, injected by type. */
export interface ProviderEntry extends Subject, Pick<CollectorEntry, 'errors'> {
  /** The container key, as the source spells the class name. */
  name?: string;
  /** The class is `abstract`: a port, never a candidate to realize one. */
  abstract?: true;
  /** The type parameters it is written with, `['T']` of `Cache<T>`: one is built per type asked for. */
  generics?: string[];
  /** The ports it implements; with the port among its `deps`, it is a wrapper. */
  implements?: string[];
  /** What a wrapper at a handler's door may answer in an op's place, by op. */
  answers?: Record<string, DeclaredAnswer[]>;
  /** What a wrapper in front of a presenter computes, field by field. */
  fieldMeta?: PresenterFieldMeta[];
}
