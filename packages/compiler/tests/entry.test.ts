/** What importing the package costs, before a function of it is called. */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const entry = join(import.meta.dirname, '../dist/index.js');
const loadedBy = (code: string) =>
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
  import { createRequire } from 'node:module';
  const compiler = await import(${JSON.stringify(entry)});
  ${code}
  console.log(Object.keys(createRequire(${JSON.stringify(entry)}).cache).some((file) => file.endsWith('/typescript.js')));
`,
    ],
    { encoding: 'utf8' },
  ).trim();

describe('the entry of the compiler', () => {
  it('loads TypeScript when a function of it is called, and no sooner', () => {
    expect(loadedBy('')).toBe('false');
    expect(
      loadedBy(
        `await compiler.scanProject(${JSON.stringify(join(import.meta.dirname, 'fixtures-identifies'))}).catch(() => {});`,
      ),
    ).toBe('true');
  });
});
