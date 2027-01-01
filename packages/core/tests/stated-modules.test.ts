/**
 * A frond a config names by MODULE — `@fougere/log`, or a package of your own.
 *
 * A module that hands back an extension is refused: what a process carries is `platform:`'s.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { ConfigModules } from '../src/project/ConfigModules.js';
import { ProjectFile } from '../src/ProjectFile.js';
import { frond } from '../src/frond/frond.js';

const modules: Record<string, Record<string, unknown>> = {
  '@acme/audit': { audit: (path: unknown) => ({ name: 'audit', path, handlers: [] }) },
  '@acme/watch': {
    watch: (options: unknown) => ({ name: 'watch', options, up: () => {} }),
  },
  '@acme/silent': { somethingElse: () => ({}) },
  './fronds/local.ts': { default: () => ({ name: 'local', handlers: [] }) },
};

describe('ConfigModules', () => {
  beforeEach(() => {
    ProjectFile.loader = async (id: string) => modules[id] ?? {};
  });

  it('hands a descriptor over as a frond, named by its key', async () => {
    const fronds = await new ConfigModules({
      cart: { extends: 'shop' },
      '@acme/audit': { options: './lines.jsonl' },
    }).fronds();

    expect(fronds).toEqual([
      { name: '@acme/audit', path: './lines.jsonl', handlers: [] },
    ]);
  });

  it('refuses an extension, naming the line platform: takes', async () => {
    await expect(
      new ConfigModules({ '@acme/watch': { options: 'x' } }).fronds(),
    ).rejects.toThrow(
      "'@acme/watch' is an extension, which a process carries, not a frond. Move it to platform: — import { watch } from '@acme/watch', then platform: [watch('x')].",
    );
  });

  it('reads the export off the last segment, and falls back to the default', async () => {
    const fronds = await new ConfigModules({ './fronds/local.ts': {} }).fronds();

    expect(fronds.map((one) => one.name)).toEqual(['local']);
  });

  it('names the export a module was supposed to have', async () => {
    await expect(new ConfigModules({ '@acme/silent': {} }).fronds()).rejects.toThrow(
      /has no export named silent/,
    );
  });

  it('says nothing about the fronds a scan finds on disk', async () => {
    const fronds = await new ConfigModules({
      cart: { extends: 'shop' },
      blog: {},
    }).fronds();

    expect(fronds).toEqual([]);
  });

  it('hands over a frond the config built in place, with nothing to import', async () => {
    const auth = frond('auth');
    const fronds = await new ConfigModules({ blog: {}, auth }).fronds();

    expect(fronds).toEqual([auth]);
  });

  it('refuses an entry whose key is not the name of the frond it holds', async () => {
    await expect(new ConfigModules({ login: frond('auth') }).fronds()).rejects.toThrow(
      "Rename the entry 'auth'",
    );
  });
});

describe('a package named only by extends', () => {
  const imported: string[] = [];
  beforeEach(() => {
    imported.length = 0;
    ProjectFile.loader = async (id: string) => {
      imported.push(id);
      if (id === '@acme/absent')
        throw Object.assign(new Error(`Cannot find package '${id}'`), {
          code: 'ERR_MODULE_NOT_FOUND',
        });

      return modules[id] ?? {};
    };
  });

  it('is imported for the frond that extends it, once for two of them', async () => {
    const fronds = await new ConfigModules({
      mine: { extends: '@acme/audit' },
      theirs: { extends: '@acme/audit' },
    }).fronds();

    expect(imported).toEqual(['@acme/audit']);
    expect(fronds.map((one) => one.name)).toEqual(['@acme/audit']);
  });

  it('keeps the options of the entry that writes the package out', async () => {
    const fronds = await new ConfigModules({
      '@acme/audit': { options: './lines.jsonl' },
      mine: { extends: '@acme/audit' },
    }).fronds();

    expect(imported).toEqual(['@acme/audit']);
    expect(fronds).toEqual([
      { name: '@acme/audit', path: './lines.jsonl', handlers: [] },
    ]);
  });

  it('refuses options on a frond, naming the module they belong to', () => {
    expect(
      () => new ConfigModules({ mine: { extends: '@acme/audit', options: 'x' } }),
    ).toThrow("Write them on '@acme/audit': '@acme/audit': { options: 'x' }.");
  });

  it('refuses a package this project cannot import, naming the entry that extends it', async () => {
    await expect(
      new ConfigModules({ mine: { extends: '@acme/absent' } }).fronds(),
    ).rejects.toThrow(
      "The entry 'mine' extends '@acme/absent', which this project cannot import",
    );
  });

  it('refuses a file named by extends', async () => {
    await expect(
      new ConfigModules({ mine: { extends: './fronds/local.ts' } }).fronds(),
    ).rejects.toThrow("extends './fronds/local.ts', a file");
  });
});
