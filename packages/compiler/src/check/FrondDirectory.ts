import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Conventions } from '@fougere/core';
import type { FrondDescriptor } from '@fougere/core/descriptor';

export interface OutsideConvention {
  /** Stable rule name — the same vocabulary `Splittability` uses. */
  rule: 'outside-convention';
  frond: string;
  filePath: string;
  kind: 'file' | 'directory';
  message: string;
}

/** The directory of a frond, of which Fougere reads what a convention names. */
export class FrondDirectory {
  private static readonly NOT_SOURCE: ReadonlySet<string> = new Set([
    'tests',
    'node_modules',
    'dist',
    'build',
    'coverage',
  ]);

  private static readonly FILES: ReadonlySet<string> = new Set([
    'frond.config.ts',
    'package.json',
    'tsconfig.json',
    'README.md',
  ]);

  constructor(
    private readonly frond: Pick<FrondDescriptor, 'name' | 'source'>,
    private readonly conventions: Conventions,
  ) {}

  /** What sits in it that nothing reads. */
  async outsideConventions(): Promise<OutsideConvention[]> {
    const { name: frond, source } = this.frond;
    const { rules, services } = this.conventions.dirs;
    const known = this.conventions.directories;
    const entries = await readdir(source.path, { withFileTypes: true }).catch(() => []);

    return entries.flatMap((entry): OutsideConvention[] => {
      const { name } = entry;
      if (name.startsWith('.') || FrondDirectory.NOT_SOURCE.has(name)) return [];
      const isDirectory = entry.isDirectory();
      if (
        isDirectory
          ? known.includes(name)
          : !name.endsWith('.ts') || FrondDirectory.FILES.has(name)
      )
        return [];
      const unread = isDirectory
        ? `Fougere reads nothing in '${name}/'. A frond's directories are ${[...known].sort().join(', ')}. `
        : `Fougere reads nothing in '${name}' at the root of the frond '${frond}'. `;

      return [
        {
          rule: 'outside-convention',
          frond,
          filePath: join(source.path, name),
          kind: isDirectory ? 'directory' : 'file',
          message: `${unread}Plain functions go in \`${rules}/\`, classes with dependencies in \`${services}/\`.`,
        },
      ];
    });
  }
}
