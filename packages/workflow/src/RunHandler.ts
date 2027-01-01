import { Release, type Releasing } from '@fougere/core';
import RunRepository from './RunRepository.js';

/** Finish what a stopped process started. */
export default class RunHandler {
  constructor(
    private runs: RunRepository,
    private releasing: Releasing,
  ) {}

  /** Redo every release whose driver stopped saying it was alive. */
  async sweep(): Promise<{ resumed: string[]; failed: string[] }> {
    const resumed: string[] = [];
    const failed: string[] = [];
    for (const run of await this.runs.abandoned()) {
      try {
        await new Release(this.releasing, run.entity, run.key).run(async () =>
          this.releasing.rowsOf(run.entity)?.delete(run.key),
        );
        resumed.push(run.id);
      } catch {
        failed.push(run.id);
      }
    }

    return { resumed, failed };
  }
}
