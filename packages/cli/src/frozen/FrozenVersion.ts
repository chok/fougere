import type { SchemaBundle, SetDiff } from '@fougere/schema';

/** What changed since the version before, as `from.json` holds it. */
export interface FrozenStep extends SetDiff {
  previous?: string;
  renamed?: Record<string, Record<string, string>>;
  /** The removed fields whose column stays, by entity. */
  kept?: Record<string, string[]>;
}

/** One recorded version: its name, and the step that reached it — absent on the first. */
export interface FrozenVersion {
  name: string;
  step?: FrozenStep;
}

/** A recorded version and the entities as they were in it. */
export interface FrozenShapes {
  name: string;
  bundle: SchemaBundle;
}
