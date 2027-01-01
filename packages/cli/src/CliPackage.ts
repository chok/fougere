import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** This package as installed: found by walking up to its manifest, since `src/` and `dist/src/` sit at different depths. */
export class CliPackage {
  static readonly directory = CliPackage.up(
    dirname(fileURLToPath(import.meta.url)),
    'package.json',
  )!;

  private static readonly manifest = JSON.parse(
    readFileSync(join(CliPackage.directory, 'package.json'), 'utf8'),
  ) as { version: string; devDependencies?: Record<string, string> };

  static readonly version = CliPackage.manifest.version;

  /** The hosts an app can be made of: what this package is tested with, adapters apart. */
  static readonly hosts: readonly string[] = Object.keys(
    CliPackage.manifest.devDependencies ?? {},
  )
    .filter(
      (name) => name.startsWith('@fougere/') && !name.startsWith('@fougere/adapter-'),
    )
    .map((name) => name.slice('@fougere/'.length));

  /** The packages of the monorepo it runs from; `undefined` once installed. */
  static siblings(): string | undefined {
    const root = CliPackage.up(CliPackage.directory, 'pnpm-workspace.yaml');

    return root && join(root, 'packages');
  }

  /** The nearest directory, from `directory` up, that holds `file`. */
  static up(directory: string, file: string): string | undefined {
    if (existsSync(join(directory, file))) return directory;

    return dirname(directory) === directory
      ? undefined
      : CliPackage.up(dirname(directory), file);
  }
}
