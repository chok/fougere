import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ManifestContent {
  name?: string;
  packageManager?: string;
  workspaces?: string[];
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  trustedDependencies?: string[];
  dependenciesMeta?: Record<string, { built: boolean }>;
}

/** The `package.json` of a directory. */
export class Manifest {
  private readonly path: string;

  constructor(readonly directory: string) {
    this.path = join(directory, 'package.json');
  }

  exists(): boolean {
    return existsSync(this.path);
  }

  read(): ManifestContent {
    return JSON.parse(readFileSync(this.path, 'utf8')) as ManifestContent;
  }

  /** Writes it again once `edit` changed it, and leaves the file alone when nothing moved. */
  change(edit: (content: ManifestContent) => void): void {
    const content = this.read();
    const before = JSON.stringify(content);
    edit(content);
    if (JSON.stringify(content) !== before)
      writeFileSync(this.path, `${JSON.stringify(content, null, 2)}\n`);
  }

  /** The packages it installs, development ones included. */
  installs(): string[] {
    const { dependencies, devDependencies } = this.read();

    return Object.keys({ ...dependencies, ...devDependencies });
  }

  /** Gives each package it installs the range `rangeOf` answers, the one it has when it answers none. */
  changeRanges(rangeOf: (name: string, range: string) => string | undefined): void {
    this.change(({ dependencies = {}, devDependencies = {} }) => {
      for (const ranges of [dependencies, devDependencies]) {
        for (const [name, range] of Object.entries(ranges))
          ranges[name] = rangeOf(name, range) ?? range;
      }
    });
  }
}
