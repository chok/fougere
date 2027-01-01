import { execFile } from 'node:child_process';
import { cp, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';

export const bin = join(import.meta.dirname, '../dist/src/bin.js');

export interface Printed {
  code: number;
  stdout: string;
  stderr: string;
}

/** Runs the program a user types, from `cwd`, and gives what it printed and how it exited. */
export function fougere(
  cwd: string,
  typed: readonly string[],
  env: Record<string, string> = {},
): Promise<Printed> {
  return new Promise((resolve) => {
    const child = execFile(
      process.execPath,
      [bin, ...typed],
      { cwd, env: { ...process.env, NO_COLOR: '1', ...env } },
      (error, stdout, stderr) =>
        resolve({ code: error ? Number(error.code) : 0, stdout, stderr }),
    );
    child.stdin?.end();
  });
}

/** A copy of a fixture under `tests/`, where `@fougere/*` still resolves. */
export async function copyOf(fixture: string): Promise<string> {
  const root = await mkdtemp(join(import.meta.dirname, '.project-'));
  await cp(join(import.meta.dirname, fixture), root, { recursive: true });

  return root;
}
