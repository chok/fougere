import type { App } from './App.js';
import type { Mount } from '../Mount.js';
import type { Field } from '@fougere/schema';
import type { TargetLocks } from '../extension/TargetLock.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';

/**
 * One process-level extension and its lifecycle.
 *
 * Documented: [lifecycle](https://fougere.dev/docs/run/lifecycle).
 */
export interface Extension {
  name: string;
  /** The fronds it brings, read before the ascent. */
  fronds?: readonly FrondDescriptor[];
  /**
   * The members it puts on a call's `state`.
   * Ex: `{ user: json(User) }`.
   */
  state?: Readonly<Record<string, Field>>;
  /** What makes a write naming a row and the deletion of that row wait for each other across two sources. */
  targetLocks?: TargetLocks;
  /** What it answers under a path of its own. */
  mount?: Mount<App>;
  up?(app: App): void | Promise<void>;
  down?(app: App): void | Promise<void>;
}
