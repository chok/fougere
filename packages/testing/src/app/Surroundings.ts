import type { Transport } from '@fougere/core';

/** What stands around the fronds a test mounts: where each other one answers, and how a call reaches it. */
export interface Surroundings {
  /** The fronds the test mounts itself; every one when absent. */
  readonly mounted?: readonly string[];
  /** Where each frond it does not mount answers, by name; absent when the config says so itself. */
  readonly remotes?: Readonly<Record<string, string>>;
  transport?(url: string): Transport;
  close?(): Promise<void>;
}
