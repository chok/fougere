import { FougereError, Logger } from '@fougere/core';
import type { HostedProject } from '../project/HostedProject.js';
import { ProjectSources } from '../project/ProjectSources.js';

/** Boots an app again at each change of the project it runs from, one change after another. */
export class Restarts {
  private readonly log = new Logger('boot');

  private last: Promise<void>;

  private unwatch?: () => void;

  constructor(
    private readonly project: HostedProject,
    private readonly reload: () => Promise<unknown>,
  ) {
    this.last = this.follow();
  }

  /** Once the restart under way is over. */
  async stop(): Promise<void> {
    await this.last;
    this.unwatch?.();
  }

  private async follow(): Promise<void> {
    const conventions = await this.project.conventions().catch(() => undefined);
    const sources = new ProjectSources(this.project.root, conventions);
    this.unwatch = sources.watch(() => {
      this.last = this.last.then(() => this.restart(sources));
    });
  }

  /** A refusal is said, and answered to who asks, until a file changes again. */
  private async restart(sources: ProjectSources): Promise<void> {
    const start = performance.now();
    sources.forget();
    try {
      await this.project.writeDerived();
      await this.reload();
      this.log.info(`reloaded in ${(performance.now() - start).toFixed(0)}ms`);
    } catch (refusal) {
      this.log.error(`reload refused — ${FougereError.from(refusal).message}`);
    }
  }
}
