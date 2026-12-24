import { join, relative } from 'node:path';
import type { Nuxt } from '@nuxt/schema';
import { frondPackage } from '@fougere/core';
import { REMOTES, frondNamesOf } from '@fougere/core/node';
import type { NuxtProject } from './NuxtProject.js';

/** `@fronds/<name>`, told to each tool of Nuxt that resolves an import. */
export class FrondPaths {
  constructor(private readonly project: NuxtProject) {}

  resolveIn(nuxt: Nuxt): void {
    Object.assign(nuxt.options.alias, this.project.aliases);
    nuxt.options.vite.resolve = { ...nuxt.options.vite.resolve, tsconfigPaths: true } as typeof nuxt.options.vite.resolve;

    const paths = this.pathsFrom(nuxt.options.buildDir);
    nuxt.hook('prepare:types', ({ tsConfig, sharedTsConfig }) => {
      for (const written of [tsConfig, sharedTsConfig]) {
        if (!written) continue;
        written.compilerOptions = { ...written.compilerOptions, paths: { ...written.compilerOptions?.paths, ...paths } };
      }
    });
  }

  private pathsFrom(buildDir: string): Record<string, string[]> {
    const { root, conventions } = this.project;
    const local = join(root, conventions.fronds);
    const filesOf = (directory: string) => `${relative(buildDir, directory)}/*`;
    const renamed = [...frondNamesOf(root, conventions)].map(([directory, name]) => [`${frondPackage(name, conventions)}/*`, [filesOf(join(local, directory))]]);

    return { [`${conventions.scope}/*`]: [filesOf(local), filesOf(join(root, REMOTES))], ...Object.fromEntries(renamed) };
  }
}
