import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureFougere, useFougereConfig } from '../src/server/boot.js';

describe('the config of a project started from elsewhere', () => {
  const root = mkdtempSync(join(tmpdir(), 'fougere-root-'));
  const elsewhere = mkdtempSync(join(tmpdir(), 'fougere-elsewhere-'));
  writeFileSync(
    join(root, 'fougere.config.mjs'),
    "export default { sources: { main: { type: 'memory' } } };",
  );

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    rmSync(root, { recursive: true, force: true });
    rmSync(elsewhere, { recursive: true, force: true });
  });

  it('is read at the root the host names', async () => {
    vi.spyOn(process, 'cwd').mockReturnValue(elsewhere);
    vi.stubEnv('FOUGERE_ROOT', root);
    configureFougere({});

    expect((await useFougereConfig()).sources).toEqual({ main: { type: 'memory' } });
  });
});
