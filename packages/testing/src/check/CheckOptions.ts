import type { SampleOptions } from '../sample/SampleOptions.js';

export interface CheckOptions extends SampleOptions {
  /** Values the generator cannot invent — the id of a row a `ref()` points at. */
  given?: Record<string, unknown>;
}

export interface DoorOptions extends CheckOptions {
  /** The audience, when the app serves named surfaces. */
  surface?: string;
}

export interface CheckAllOptions extends DoorOptions {
  /** Entities to leave out, by name — one whose rows a test cannot seed, typically. */
  except?: string[];
  /** Skip the comparison of the doors. The contract and the leak are still checked. */
  facades?: boolean;
}
