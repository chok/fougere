/** Each command takes its own flags, through the program a user types: `--json` is read by the command, never sent. */
import { execFile } from 'node:child_process';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const bin = join(import.meta.dirname, '../dist/src/bin.js');
const fougere = (...typed: string[]) =>
  promisify(execFile)(process.execPath, [bin, ...typed], {
    cwd: join(import.meta.dirname, 'fixtures-graph'),
  });

describe('the flags of a command', () => {
  it.each([
    ['check'],
    ['graph', '--min-entities', '3'],
    ['load-test', '--out', ''],
    ['explain'],
    ['ports'],
  ])(
    '%s --json prints its report',
    async (...typed) => {
      const { stdout } = await fougere(...typed, '--json');

      expect(() => JSON.parse(stdout)).not.toThrow();
    },
    30_000,
  );

  it('serve --host refuses to open to other machines when it cannot tell who calls', async () => {
    const root = await mkdtemp(join(import.meta.dirname, '.serve-'));
    try {
      await cp(join(import.meta.dirname, 'fixtures-graph'), root, { recursive: true });
      const typed = (...words: string[]) =>
        promisify(execFile)(process.execPath, [bin, ...words], {
          cwd: root,
          env: { ...process.env, FOUGERE_ROOT_KEY: '' },
        });
      await typed('build');
      const refused = await typed('serve', '--host', '0.0.0.0', '--port', '4697').catch(
        (failed: { code: number; stdout: string; stderr: string }) => failed,
      );

      expect(refused).toMatchObject({ code: 1 });
      expect(refused.stdout + refused.stderr).toContain(
        "A receiver on '0.0.0.0' can be reached from other machines",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it.each([[['v2']], [['--version', 'v2']]])(
    'freeze %j records the version',
    async (typed) => {
      const root = await mkdtemp(join(tmpdir(), 'fougere-freeze-'));
      await cp(join(import.meta.dirname, 'fixtures-freeze'), root, { recursive: true });

      const { stdout } = await fougere('freeze', ...typed, '--root', root, '--json');

      expect(JSON.parse(stdout)).toMatchObject({
        version: 'v2',
        previous: 'v1',
        written: true,
      });
    },
    30_000,
  );

  it('refuses one the command does not have', async () => {
    await expect(fougere('check', '--json', '--zut', '1')).rejects.toMatchObject({
      stderr: expect.stringContaining('fougere check has no --zut.'),
    });
  }, 30_000);
});
