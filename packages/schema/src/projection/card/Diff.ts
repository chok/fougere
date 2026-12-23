import type { Change } from './Change.js';
import type { RenameCandidate } from './RenameCandidate.js';

/** What changed between two descriptions of one entity. */
export interface Diff {
  changes: Change[];
  /** Questions the comparison refuses to decide without an explicit rename declaration. */
  ambiguous: RenameCandidate[];
}
