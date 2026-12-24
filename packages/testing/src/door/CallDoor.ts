import type { DoorInput } from './DoorInput.js';

/** One way into an app, called as its own callers do. */
export interface CallDoor {
  readonly name: string;
  /** What the operation answers there, out of the protocol's envelope; a refusal is thrown. */
  call(operation: string, sent?: DoorInput): Promise<unknown>;
}
