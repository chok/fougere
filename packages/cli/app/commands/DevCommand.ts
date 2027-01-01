import { ProjectSources } from '@fougere/app/project';
import { Conventions } from '@fougere/core';
import { Project } from '@fougere/core/node';
import ServeCommand, { type Hosting } from './ServeCommand.js';

/** `fougere serve` from the sources, booted again when one changes. */
export default class DevCommand extends ServeCommand {
  static override readonly example: string = 'fougere dev';

  static override readonly runsBuild = false;

  /** Its reader wants the address, where a deployment reads how it started. */
  protected override readonly bootLevel = 'warn';

  protected override async hosting(
    root: string,
    running: string | undefined,
  ): Promise<Hosting> {
    const project = new Project(root);
    const config = await project.config();
    const sources = new ProjectSources(root, new Conventions(config.conventions));
    const { bootApp } = await import('@fougere/defaults');

    return { boot: () => bootApp(root, { process: running }), sources, config };
  }
}
