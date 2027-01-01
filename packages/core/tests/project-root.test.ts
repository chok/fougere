/**
 * An app finds the project it belongs to by itself — `root: '../..'` in every starter was a fact
 * the tree already states.
 */
import { describe, it, expect } from 'vitest';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Project } from '../src/node.js';

const tree = (...dirs: string[]) => {
  const root = mkdtempSync(join(tmpdir(), 'project-root-'));
  for (const dir of dirs) mkdirSync(join(root, dir), { recursive: true });

  return root;
};

describe('Project.around', () => {
  it('finds the workspace holding the fronds, from an app under apps/', () => {
    const root = tree('fronds/blog', 'apps/web/src');

    expect(Project.around(join(root, 'apps/web')).root).toBe(root);
    expect(Project.around(join(root, 'apps/web/src')).root).toBe(root);
  });

  it('is the app itself when the app keeps its own fronds', () => {
    const root = tree('demo/fronds/blog');

    expect(Project.around(join(root, 'demo')).root).toBe(join(root, 'demo'));
  });

  it('falls back on the config file when no frond exists yet', () => {
    const root = tree('apps/web');
    writeFileSync(join(root, 'fougere.config.ts'), 'export default {};\n');

    expect(Project.around(join(root, 'apps/web')).root).toBe(root);
  });
});
