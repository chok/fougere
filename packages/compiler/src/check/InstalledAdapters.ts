import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

interface Manifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

/** The adapters a project depends on, by the name an entity addresses each: `sql` for `@fougere/adapter-sql`. */
export class InstalledAdapters {
  private static readonly PACKAGE = /^@fougere\/adapter-(.+)$/;

  constructor(private readonly root: string) {}

  /** Empty when the project has no `package.json` to read. */
  async names(): Promise<string[]> {
    const { dependencies, devDependencies } = await this.manifest();

    return Object.keys({ ...dependencies, ...devDependencies }).flatMap(
      (name) => InstalledAdapters.PACKAGE.exec(name)?.[1] ?? [],
    );
  }

  private async manifest(): Promise<Manifest> {
    try {
      return JSON.parse(
        await readFile(join(this.root, 'package.json'), 'utf8'),
      ) as Manifest;
    } catch {
      return {};
    }
  }
}
