import ts from '@typescript/typescript6';
import { readdir, readFile } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';

/** The TypeScript sources under a directory, at any depth. */
export class SourceTree {
  constructor(private readonly directory: string) {}

  /** Whether a path sits under a directory. */
  static isInside(directory: string, path: string): boolean {
    const below = relative(directory, path);

    return below !== '' && !below.startsWith('..') && !isAbsolute(below);
  }

  /** What each file imports, as it writes it. */
  async imports(): Promise<{ filePath: string; specifier: string }[]> {
    const imports: { filePath: string; specifier: string }[] = [];
    for (const filePath of await this.filesUnder(this.directory)) {
      const text = await readFile(filePath, 'utf8').catch(() => '');
      imports.push(
        ...ts
          .preProcessFile(text, true, true)
          .importedFiles.map(({ fileName }) => ({ filePath, specifier: fileName })),
      );
    }

    return imports;
  }

  private async filesUnder(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
    const files = await Promise.all(
      entries
        .filter(({ name }) => name !== 'node_modules' && !name.startsWith('.'))
        .map(async (entry) => {
          const path = join(directory, entry.name);
          if (entry.isDirectory()) return this.filesUnder(path);

          return entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')
            ? [path]
            : [];
        }),
    );

    return files.flat();
  }
}
