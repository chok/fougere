import { ProjectSources } from '@fougere/app/project';
import { ProjectLoader } from '../../src/ProjectLoader.js';
import ServeCommand, { type Hosting } from './ServeCommand.js';

/** `fougere serve` from the sources, booted again when one changes. */
export default class DevCommand extends ServeCommand {
  static override readonly example: string = 'fougere dev';

  static override readonly runsBuild = false;

  /** Its reader wants the address, where a deployment reads how it started. */
  protected override readonly bootLevel = 'warn';

  protected override async hosting(root: string, running: string | undefined): Promise<Hosting> {
    const sources = new ProjectSources(root, await ProjectLoader.install(root));
    const { bootApp } = await import('@fougere/defaults');

    const boot = () => {
      sources.forget();

      return bootApp(root, { process: running });
    };

    return { boot, sources };
  }
}
