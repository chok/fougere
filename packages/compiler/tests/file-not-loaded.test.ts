import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanProject } from '../src/index.js';

const roots: string[] = [];

function project(handler: string): string {
  const root = mkdtempSync(join(import.meta.dirname, '.not-loaded-'));
  roots.push(root);
  mkdirSync(join(root, 'fronds/note/handlers'), { recursive: true });
  writeFileSync(join(root, 'fronds/note/handlers/NoteHandler.ts'), handler);

  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('a file of a frond that does not load', () => {
  it('stops the boot naming the file, and keeps the failure', async () => {
    const root = project("\n\nthrow new TypeError('no such column');\n");

    await expect(scanProject(root)).rejects.toMatchObject({
      reasons: [
        {
          code: 'file-not-loaded',
          message: 'no such column',
          filePath: expect.stringMatching(/NoteHandler\.ts(:\d+)?$/),
        },
      ],
      cause: expect.any(TypeError),
    });
  });
});
