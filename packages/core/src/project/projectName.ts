import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

/** What a project is called: its `package.json` says so, or the directory it is in. */
export function projectNameOf(root: string): string {
  const manifest = join(root, 'package.json');
  const { name } = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string } : {};

  return name ?? basename(resolve(root));
}
