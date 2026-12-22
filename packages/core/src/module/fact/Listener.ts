import { addressOf } from '../../wire/Facade.js';

/** An operation an announcement calls: the key of the facade serving it, and its name. */
export class Listener {
  constructor(readonly facade: string, readonly op: string) {}

  /** `search.index`, as a message names it. */
  toString(): string {
    return `${addressOf(this.facade)}.${this.op}`;
  }

  isSame(other: Listener): boolean {
    return other.facade === this.facade && other.op === this.op;
  }
}
