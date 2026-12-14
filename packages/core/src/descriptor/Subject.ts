import type { Ctor } from '../Ctor.js';
import type { Dependency } from '../wire/Dependency.js';
import type { Extended } from '../prefab/Extended.js';

/** A class the boot builds — what its constructor asks for, and where the scan found it. */
export interface Subject {
  ctor: Ctor;
  /** What its constructor asks for, each the type as it is written. */
  asks: readonly Dependency[];
  /** The same, as the container keys them. */
  deps: string[];
  /** Absolute file path (for debugging). */
  filePath: string;
  /** The generic it is built on, with what it is built on it for. */
  extends?: Extended;
}
