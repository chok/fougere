import { existsSync, readFileSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { createPathsMatcher, getTsconfig, type TsConfigResult } from 'get-tsconfig';
import type { Conventions } from '../config/Conventions.js';

/** Where `fougere sync` writes a frond another process serves — versioned, since only that process can write it again. */
export const REMOTES = 'remotes';

/** The directories of a project that hold a frond each, its own and those `fougere sync` wrote. */
export class FrondDirectories {
  constructor(
    private readonly root: string,
    private readonly conventions: Conventions,
  ) {}

  /**
   * The fronds whose directory does not give their name, read off the project's `tsconfig.json`.
   * Ex: `"@fronds/blog/*": ["./fronds/blog-v2/*"]`.
   *
   * Documented: [fronds](https://fougere.dev/docs/concepts/configuration).
   */
  names(): Map<string, string> {
    const names = new Map<string, string>();
    if (!existsSync(join(this.root, 'tsconfig.json'))) return names;

    const frondsDir = resolve(this.root, this.conventions.fronds);
    const tsconfig = this.tsconfig();
    const matches = tsconfig ? createPathsMatcher(tsconfig) : null;
    const prefix = this.conventions.packageOf('');
    for (const key of Object.keys(tsconfig?.config.compilerOptions?.paths ?? {})) {
      const name =
        key.startsWith(prefix) && key.endsWith('/*')
          ? key.slice(prefix.length, -'/*'.length)
          : '';
      if (!name || name.includes('*') || name.includes('/')) continue;

      const target = matches?.(`${prefix}${name}/x`)[0];
      const directory = target
        ? relative(frondsDir, dirname(target)).split(sep)[0]
        : undefined;
      if (directory && directory !== name && !directory.startsWith('..'))
        names.set(directory, name);
    }

    return names;
  }

  /** `@fronds/<name>` → its directory. */
  async aliases(): Promise<Record<string, string>> {
    const names = this.names();
    const aliases: Record<string, string> = {};
    for (const base of [this.conventions.fronds, REMOTES]) {
      const entries = await readdir(resolve(this.root, base), {
        withFileTypes: true,
      }).catch(() => []);
      for (const directory of entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)) {
        aliases[this.conventions.packageOf(names.get(directory) ?? directory)] ??=
          resolve(this.root, base, directory);
      }
    }

    return aliases;
  }

  private tsconfig(): TsConfigResult | null {
    try {
      return getTsconfig(this.root);
    } catch (failure) {
      const namesFronds = readFileSync(join(this.root, 'tsconfig.json'), 'utf8').includes(
        `"${this.conventions.packageOf('')}`,
      );
      const extendsWhatIsNotWrittenYet =
        failure instanceof Error && failure.message.endsWith('not found.');
      if (namesFronds || !extendsWhatIsNotWrittenYet) throw failure;

      return null;
    }
  }
}
