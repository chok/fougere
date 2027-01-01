import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Project } from '../src/node.js';

function projectWith(tsconfig: object): string {
  const root = mkdtempSync(join(tmpdir(), 'fougere-aliases-'));
  mkdirSync(join(root, 'fronds', 'blog-v2'), { recursive: true });
  writeFileSync(join(root, 'tsconfig.json'), JSON.stringify(tsconfig));

  return root;
}

describe('the names of the fronds, read off the tsconfig', () => {
  it('reads a project whose tsconfig extends a file Nuxt has not written yet, as after a clone', async () => {
    const root = projectWith({ extends: './.nuxt/tsconfig.json' });

    expect(await new Project(root).aliases()).toEqual({
      '@fronds/blog-v2': join(root, 'fronds', 'blog-v2'),
    });
  });

  it('refuses it when the same tsconfig names a frond, rather than forgetting the name', async () => {
    const root = projectWith({
      extends: './.nuxt/tsconfig.json',
      compilerOptions: { paths: { '@fronds/blog/*': ['./fronds/blog-v2/*'] } },
    });

    await expect(new Project(root).aliases()).rejects.toThrow('not found');
  });
});
