import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { ProjectFile } from '../ProjectFile.js';
import type { FougereConfig } from './FougereConfig.js';

/** A `fougere.config.ts`, of a project or of one of its apps. */
export class ConfigFile {
  private static readonly NAMES = [
    'fougere.config.ts',
    'fougere.config.js',
    'fougere.config.mjs',
  ];

  private constructor(readonly path: string) {}

  static in(directory: string): ConfigFile | undefined {
    const path = ConfigFile.NAMES.map((name) => resolve(directory, name)).find(
      (candidate) => existsSync(candidate),
    );

    return path === undefined ? undefined : new ConfigFile(path);
  }

  /** The nearest one from a directory up, which is the one an app reads. */
  static near(directory: string): ConfigFile | undefined {
    for (let at = resolve(directory); ; at = dirname(at)) {
      const file = ConfigFile.in(at);
      if (file || dirname(at) === at) return file;
    }
  }

  async load(options?: { fresh?: boolean }): Promise<FougereConfig> {
    const exported = await new ProjectFile(this.path).load(options);

    return exported.default ?? exported;
  }
}
