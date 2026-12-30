import type { Diff } from './Diff.js';

export interface SetDiff {
  entitiesAdded: string[];
  entitiesRemoved: string[];
  entities: Record<string, Diff>;
}
