import { existsSync, realpathSync, watch } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { Conventions } from '@fougere/core';
import { REMOTES } from '@fougere/core/node';

/** The files a project runs from in development, whose change starts it again. */
export class ProjectSources {
  /** An editor writes one save in several times. */
  private static readonly SETTLE_MS = 60;

  private static readonly ROOT_FILE = /^(fougere\.config|fronds)\.m?[jt]s$/;

  constructor(
    private readonly root: string,
    private readonly conventions: Conventions = Conventions.default,
  ) {}

  /** Calls `onChange` once per change of a frond or of the config, until what it answers is called; keeps no process alive by itself. */
  watch(onChange: () => void): () => void {
    let settling: NodeJS.Timeout | undefined;
    const settle = () => {
      clearTimeout(settling);
      settling = setTimeout(onChange, ProjectSources.SETTLE_MS);
    };

    const watchers = [
      ...this.directories.map((directory) =>
        watch(directory, { recursive: true }, settle),
      ),
      watch(this.root, (_event, name) => {
        if (name && ProjectSources.ROOT_FILE.test(name)) settle();
      }),
    ];
    for (const watcher of watchers) watcher.unref();

    return () => {
      clearTimeout(settling);
      for (const watcher of watchers) watcher.close();
    };
  }

  /** The files are read again at their next import, each one once: two entities naming each other stay one class each. */
  forget(): void {
    const { cache } = createRequire(import.meta.url);
    const project = realpathSync(this.root) + sep;
    const installed = `${sep}node_modules${sep}`;
    for (const path of Object.keys(cache)) {
      if (path.startsWith(project) && !path.slice(project.length - 1).includes(installed))
        delete cache[path];
    }
  }

  private get directories(): string[] {
    return [this.conventions.fronds, REMOTES]
      .map((name) => resolve(this.root, name))
      .filter((directory) => existsSync(directory));
  }
}
