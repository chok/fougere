import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ProjectFile } from '../ProjectFile.js';
import type { FrondConfig } from './FrondConfig.js';

/** The `frond.config.ts` of a frond, which may have none. */
export class FrondConfigFile {
  private static readonly NAMES = [
    'frond.config.ts',
    'frond.config.js',
    'frond.config.mjs',
  ];

  readonly path: string | undefined;

  constructor(frondDirectory: string) {
    this.path = FrondConfigFile.NAMES.map((name) => resolve(frondDirectory, name)).find(
      (path) => existsSync(path),
    );
  }

  async load(): Promise<FrondConfig | undefined> {
    if (!this.path) return undefined;
    const exported = await new ProjectFile(this.path).load();

    return exported.default ?? exported;
  }
}
