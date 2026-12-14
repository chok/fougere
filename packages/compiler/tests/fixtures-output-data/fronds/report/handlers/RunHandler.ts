import type { Repository } from '@fougere/core';
import Run from '../entities/Run.js';

/** Three outputs: one declared, one already data, one that is neither. */
export default class RunHandler {
  constructor(private runs: Repository<Run>) {}

  /** Every run — a declared entity, whose `created()` field leaves as an ISO string. */
  async list(): Promise<Run[]> {
    return this.runs.list();
  }

  /** How many there are — data, and nothing converts it because nothing has to. */
  async findCount(): Promise<{ count: number; ok: true }> {
    return { count: (await this.runs.list()).length, ok: true };
  }

  /** No return type written — the checker holds one, so the contract does too. */
  async findFirst() {
    return (await this.runs.list())[0];
  }

  /** A `Map` is lost on the wire: local callers would read its entries, remote ones an empty object. */
  async findLast(): Promise<{ at: Map<string, number> }> {
    return { at: new Map() };
  }
}
