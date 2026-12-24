import { resolve } from 'node:path';
import { REMOTES } from '@fougere/core/node';
import { ProjectLoader } from '../../src/ProjectLoader.js';
import ServeCommand, { type Hosting } from './ServeCommand.js';

/** `fougere serve` from the sources, booted again when one changes. */
export default class DevCommand extends ServeCommand {
  static override readonly example: string = 'fougere dev';

  static override readonly runsBuild = false;

  /** Its reader wants the address, where a deployment reads how it started. */
  protected override readonly bootLevel = 'warn';

  protected override async hosting(root: string, running: string | undefined): Promise<Hosting> {
    const conventions = await ProjectLoader.install(root);
    const { bootApp } = await import('@fougere/defaults');

    const boot = () => {
      ProjectLoader.forget(root);

      return bootApp(root, { process: running });
    };

    return { boot, watched: [resolve(root, conventions.fronds), resolve(root, REMOTES)], isRootFile: (name) => /^(fougere\.config|fronds)\.m?[jt]s$/.test(name) };
  }
}
