import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

/**
 * The files of a package that register something when they are imported, as its `sideEffects` lists them.
 * Nitro reads its own list instead, and drops an import that binds no name: a built app then has no `http` transport.
 */
export class RegisteringFiles {
  private readonly byPackage = new Map<string, ReadonlySet<string>>();

  has(id: string): boolean {
    const directory = this.packageOf(dirname(id));
    if (directory === undefined) return false;

    const listed = this.byPackage.get(directory) ?? this.listedIn(directory);
    this.byPackage.set(directory, listed);

    return listed.has(`./${relative(directory, id).replaceAll('\\', '/')}`);
  }

  /** A package that lists none, or says `true`, is left to Nitro. */
  private listedIn(directory: string): ReadonlySet<string> {
    const { sideEffects } = JSON.parse(
      readFileSync(join(directory, 'package.json'), 'utf8'),
    ) as { sideEffects?: boolean | string[] };

    return new Set(Array.isArray(sideEffects) ? sideEffects : []);
  }

  private packageOf(directory: string): string | undefined {
    if (existsSync(join(directory, 'package.json'))) return directory;

    return dirname(directory) === directory
      ? undefined
      : this.packageOf(dirname(directory));
  }
}
