/** @fougere/nuxt — Nuxt module. */
import { createResolver, defineNuxtModule } from '@nuxt/kit';
import { AppSurface } from './build/AppSurface.js';
import { GeneratedFiles } from './build/GeneratedFiles.js';
import { NitroBuild } from './build/NitroBuild.js';
import { ServerOutput } from './build/ServerOutput.js';
import { EntityNames } from './project/EntityNames.js';
import { FrondPaths } from './project/FrondPaths.js';
import { ModuleOptions, type FougereModuleOptions } from './project/ModuleOptions.js';
import { NuxtProject } from './project/NuxtProject.js';
import { WatchedPaths } from './project/WatchedPaths.js';

export type { FougereModuleOptions };

const { resolve } = createResolver(import.meta.url);
const runtime = (path: string): string => resolve('./runtime', path);

export default defineNuxtModule<FougereModuleOptions>({
  meta: { name: '@fougere/nuxt', configKey: 'fougere' },

  async setup(options, nuxt) {
    const project = await NuxtProject.around(
      nuxt.options.rootDir,
      new ModuleOptions(options),
    );
    process.env.FOUGERE_ROOT = project.root;

    new ServerOutput().configure(project.config);
    new NitroBuild().configureIn(nuxt);
    new FrondPaths(project).resolveIn(nuxt);
    new EntityNames(project).keepIn(nuxt.options.vite);
    nuxt.options.watch.push(...new WatchedPaths(project).from(nuxt.options.srcDir));
    new AppSurface(project, runtime).add();
    new GeneratedFiles(project, runtime).writeIn(nuxt);
  },
});
