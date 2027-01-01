import { describe, it, expect } from 'vitest';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Project } from '../src/node.js';

function project(...apps: string[]): string {
  const root = mkdtempSync(join(tmpdir(), 'apps-'));
  for (const app of apps) mkdirSync(join(root, 'apps', app, 'src'), { recursive: true });

  return root;
}

describe('an app', () => {
  it('is named by its directory under apps/, from anywhere inside it', () => {
    const root = project('web');

    expect(new Project(root).appAt(join(root, 'apps', 'web'))).toBe('web');
    expect(new Project(root).appAt(join(root, 'apps', 'web', 'src'))).toBe('web');
  });

  it('is read off the directory it runs from, the project found above it', () => {
    const root = project('web');
    mkdirSync(join(root, 'fronds'));

    expect(
      Project.around(join(root, 'apps', 'web')).appAt(join(root, 'apps', 'web')),
    ).toBe('web');
    expect(Project.around(root).appAt(root)).toBeUndefined();
  });

  it('has no name outside apps/', () => {
    const root = project('web');

    expect(new Project(root).appAt(root)).toBeUndefined();
    expect(new Project(root).appAt(join(root, 'apps'))).toBeUndefined();
  });

  it('is every directory under apps/', () => {
    expect(new Project(project('web', 'ops')).apps).toEqual(['ops', 'web']);
    expect(new Project(project()).apps).toEqual([]);
  });
});

describe('apps: in the config', () => {
  it('refuses an entry naming no directory under apps/, naming the ones there are', () => {
    expect(() =>
      new Project(project('web', 'ops')).refuseUnknownApps({ apps: { wbe: {} } }),
    ).toThrow("apps.wbe names no directory under apps/. The project has 'ops', 'web'.");
  });

  it('accepts an entry for each app the project holds', () => {
    expect(() =>
      new Project(project('web')).refuseUnknownApps({ apps: { web: {} } }),
    ).not.toThrow();
  });
});
