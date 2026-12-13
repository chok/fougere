/** Each command takes its own flags, through the program a user types: `--json` is read by the command, never sent. */
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const bin = join(import.meta.dirname, '../dist/src/bin.js');
const fougere = (...typed: string[]) => promisify(execFile)(process.execPath, [bin, ...typed], { cwd: join(import.meta.dirname, 'fixtures-graph') });

describe('the flags of a command', () => {
  it.each([['check'], ['graph', '--min-entities', '3'], ['load', '--out', ''], ['explain'], ['ports']])('%s --json prints its report', async (...typed) => {
    const { stdout } = await fougere(...typed, '--json');

    expect(() => JSON.parse(stdout)).not.toThrow();
  }, 30_000);

  it('refuses one the command does not have', async () => {
    await expect(fougere('check', '--json', '--zut', '1')).rejects.toMatchObject({ stderr: expect.stringContaining('zut: Unknown field') });
  }, 30_000);
});
