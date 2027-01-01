import { existsSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { DEFAULT_CONVENTIONS, resolveConventions } from '@fougere/core';
import { loadConfig } from '@fougere/core/node';

/** What a test file says of its subject by where it sits: its project, and the frond it is under. */
export class TestScope {
  private constructor(
    /** Where `fronds/` and `fougere.config.ts` live. */
    readonly root: string,
    /** The frond under test; absent, every frond is real. */
    readonly frond?: string,
  ) {}

  /** `undefined` for a file under no project. */
  static async find(path: string): Promise<TestScope | undefined> {
    const root = TestScope.rootOf(dirname(path));
    if (root === undefined) return undefined;
    const { fronds } = resolveConventions((await loadConfig(root)).conventions);

    return new TestScope(root, TestScope.frondIn(path, fronds));
  }

  private static rootOf(directory: string): string | undefined {
    if (existsSync(join(directory, 'fougere.config.ts')) || existsSync(join(directory, DEFAULT_CONVENTIONS.fronds))) return directory;
    const parent = dirname(directory);

    return parent === directory ? undefined : TestScope.rootOf(parent);
  }

  /** The innermost one, since a synced neighbour lives under a frond too. */
  private static frondIn(path: string, directory: string): string | undefined {
    const parts = path.split(sep);
    const position = parts.lastIndexOf(directory);
    const name = position === -1 ? undefined : parts[position + 1];

    return name === undefined || name.endsWith('.ts') ? undefined : name;
  }
}
