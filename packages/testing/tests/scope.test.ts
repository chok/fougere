/** A test file says its subject by where it sits. */
import { afterAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TestScope } from '../src/app/TestScope.js';

const fixtures = join(import.meta.dirname, 'fixtures');
const renamed = mkdtempSync(join(tmpdir(), 'fougere-scope-'));
mkdirSync(join(renamed, 'domains/blog/tests'), { recursive: true });
writeFileSync(
  join(renamed, 'fougere.config.ts'),
  "export default { conventions: { fronds: 'domains' } };\n",
);
afterAll(() => {
  rmSync(renamed, { recursive: true, force: true });
});

describe('the scope of a test file', () => {
  it('is its project, and the frond it is under', async () => {
    expect(
      await TestScope.find(join(fixtures, 'fronds/press/tests/x.test.ts')),
    ).toMatchObject({ root: fixtures, frond: 'press' });
  });

  it('ignores how deep below `tests/` the file is', async () => {
    expect(
      await TestScope.find(join(fixtures, 'fronds/press/tests/deep/nested/x.test.ts')),
    ).toMatchObject({ frond: 'press' });
  });

  it('names no frond above the fronds', async () => {
    expect(
      (await TestScope.find(join(fixtures, 'tests/x.test.ts')))!.frond,
    ).toBeUndefined();
  });

  it('takes the innermost one, since a synced neighbour lives under a frond too', async () => {
    expect(
      await TestScope.find(join(fixtures, 'fronds/press/remotes/fronds/user/x.test.ts')),
    ).toMatchObject({ frond: 'user' });
  });

  it('reads the directory a project renamed', async () => {
    expect(
      await TestScope.find(join(renamed, 'domains/blog/tests/x.test.ts')),
    ).toMatchObject({ root: renamed, frond: 'blog' });
  });

  it('is nothing outside any project', async () => {
    expect(await TestScope.find('/tmp/nowhere/x.test.ts')).toBeUndefined();
  });
});
