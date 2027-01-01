import { existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { FACADE, Project, REMOTES } from '@fougere/core/node';
import type { Conventions } from '@fougere/core';

const FACADE_MODULE = '@fronds/facade';

/** Where the modules of a project are, for a bundler that does not read `paths` or not whole. */
export class FrondModules {
  constructor(
    private readonly root: string,
    private readonly app: string,
    private readonly conventions: Conventions,
  ) {}

  /** Turbopack takes patterns, from the directory of the app. */
  get forTurbopack(): Record<string, string> {
    const { scope } = this.conventions;

    return {
      [FACADE_MODULE]: this.fromApp(join(this.root, FACADE)),
      [`${scope}/*.js`]: `${this.fromApp(this.local)}/*.ts`,
      ...Object.fromEntries(
        this.elsewhere.map(([name, directory]) => [
          `${scope}/${name}/*.js`,
          `${this.fromApp(directory)}/*.ts`,
        ]),
      ),
    };
  }

  /** Webpack takes directories, a longer name before the one it starts with. */
  aliases(own: Record<string, unknown> = {}): Record<string, unknown> {
    const { scope } = this.conventions;

    return {
      [FACADE_MODULE]: join(this.root, FACADE),
      ...own,
      ...Object.fromEntries(
        this.elsewhere.map(([name, directory]) => [`${scope}/${name}`, directory]),
      ),
      [scope]: this.local,
    };
  }

  private get local(): string {
    return join(this.root, this.conventions.fronds);
  }

  /** The fronds brought from another project, and those whose directory has another name. */
  private get elsewhere(): [name: string, directory: string][] {
    const remotes = join(this.root, REMOTES);
    const brought = (
      existsSync(remotes) ? readdirSync(remotes, { withFileTypes: true }) : []
    )
      .filter((entry) => entry.isDirectory() && !existsSync(join(this.local, entry.name)))
      .map(({ name }): [string, string] => [name, join(remotes, name)]);
    const renamed = [
      ...new Project(this.root).frondDirectories(this.conventions).names(),
    ].map(([directory, name]): [string, string] => [name, join(this.local, directory)]);

    return [...brought, ...renamed];
  }

  private fromApp(path: string): string {
    return `./${relative(this.app, path)}`;
  }
}
