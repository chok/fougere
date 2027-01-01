import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { REMOTES } from '@fougere/core/node';
import type { NuxtProject } from './NuxtProject.js';

/** What `nuxt dev` starts again for: the config, and any file of a frond, one written since included. */
export class WatchedPaths {
  constructor(private readonly project: NuxtProject) {}

  /** As `watch:` of Nuxt takes them, a directory being watched by its path and recognized by a pattern. */
  from(srcDir: string): (string | RegExp)[] {
    return [
      ...this.files,
      ...this.directories,
      ...this.directories.map((directory) => WatchedPaths.under(directory, srcDir)),
    ];
  }

  private get files(): string[] {
    const { expectedConfigFile, fronds } = this.project;

    return [expectedConfigFile, ...(fronds.file === undefined ? [] : [fronds.file])];
  }

  private get directories(): string[] {
    const { root, conventions } = this.project;

    return [conventions.fronds, REMOTES]
      .map((name) => join(root, name))
      .filter((directory) => existsSync(directory));
  }

  private static under(directory: string, srcDir: string): RegExp {
    return new RegExp(
      `^${relative(srcDir, directory).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\\\/]`,
    );
  }
}
