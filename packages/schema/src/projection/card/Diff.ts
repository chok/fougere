import type { Change } from './Change.js';
import type { RenameCandidate } from './RenameCandidate.js';

/** The differences between two versions of an entity. */
export interface Diff {
  changes: Change[];
  ambiguous: RenameCandidate[];
}
