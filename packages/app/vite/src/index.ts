/** `@fougere/vite` — the one place a Vite-built host is told what a Fougere app needs. */
import { resolve } from 'node:path';
import { HostedProject } from '@fougere/app/project';
import { Project } from '@fougere/core/node';
import type { Plugin } from 'vite';
import { BuildConfig } from './BuildConfig.js';
import { DevDoors } from './DevDoors.js';
import type { FougereViteOptions } from './FougereViteOptions.js';

export { RUNTIME_PACKAGES } from '@fougere/core/node';
export type { FougereViteOptions };

/**
 * What a Vite app needs to hold Fougere: its fronds resolved, its entities' names kept, and its doors in development.
 * Ex: `plugins: [fougere(), react()]`.
 */
export function fougere(options: FougereViteOptions = {}): Plugin {
  const projectOf = (app: string) =>
    new HostedProject(
      options.root ? resolve(app, options.root) : Project.around(app).root,
    );
  let project = projectOf(process.cwd());

  return {
    name: 'fougere',
    config: {
      order: 'post',
      async handler(config) {
        project = projectOf(resolve(config.root ?? process.cwd()));
        process.env.FOUGERE_ROOT = project.root;
        await new BuildConfig(config, options).writeFor(project);
      },
    },
    async buildStart() {
      await project.writeDerived();
    },
    configureServer({ config, middlewares }) {
      if (options.serve === false) return;
      const doors = new DevDoors(config.appType !== 'custom');
      middlewares.use((request, response, next) => doors.handle(request, response, next));
    },
  };
}
