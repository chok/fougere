/** What Next is told, over what the app's own config says. */
import { describe, it, expect, vi } from 'vitest';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Conventions } from '@fougere/core';
import { BuildConfig } from '../src/BuildConfig.js';
import { withFougere as hosted } from '../src/config.js';
import entityName from '../src/entity-name.js';

const withFougere = (config = {}) =>
  new BuildConfig(config, {
    root: process.cwd(),
    app: process.cwd(),
    conventions: Conventions.default,
  }).all;

function runWebpack(config: ReturnType<typeof withFougere>, webpackConfig: any = {}) {
  const context = { isServer: true } as any;

  return (config.webpack as (c: any, ctx: any) => any)(webpackConfig, context);
}

describe('a project that renames its directories', () => {
  it('resolves its fronds where its config puts them, under its scope', async () => {
    const root = mkdtempSync(join(tmpdir(), 'fougere-next-'));
    mkdirSync(join(root, 'domains/catalog'), { recursive: true });
    writeFileSync(
      join(root, 'fougere.config.ts'),
      "export default { conventions: { scope: '@shop', fronds: 'domains' } };\n",
    );

    const config = await hosted({}, { root })('phase-production-build');
    const { resolve } = runWebpack(config);

    expect(resolve.alias['@shop']).toBe(join(root, 'domains'));
    expect(resolve.alias['@fronds']).toBeUndefined();
    expect(Object.keys(config.turbopack!.resolveAlias!)).toContain('@shop/*.js');
  });
});

describe('serverExternalPackages', () => {
  it('lists what a boot loads at runtime — it reads frond sources off disk', () => {
    const list = withFougere().serverExternalPackages!;
    expect(list).toContain('jiti');
    expect(list).toContain('@fougere/core');
    expect(list).toContain('better-sqlite3');
  });

  it("adds to the app's own list rather than replacing it", () => {
    const list = withFougere({
      serverExternalPackages: ['sharp'],
    }).serverExternalPackages!;
    expect(list).toContain('sharp');
    expect(list).toContain('jiti');
  });

  it('lists each package once', () => {
    const list = withFougere({
      serverExternalPackages: ['jiti'],
    }).serverExternalPackages!;
    expect(list.filter((p) => p === 'jiti')).toHaveLength(1);
  });

  it('leaves the rest of the config untouched', () => {
    expect(withFougere({ reactStrictMode: true }).reactStrictMode).toBe(true);
  });
});

describe('the name of an entity', () => {
  it('is written in its file, where no minifier shortens it', () => {
    const source = 'export default class Post extends entity({ id: primary() }) {}\n';

    expect(entityName(source)).toBe(
      `${source}\nObject.defineProperty(Post, 'name', { value: 'Post' });\n`,
    );
    expect(entityName('export const slug = 1;')).toBe('export const slug = 1;');
  });

  it('is written in the files of `entities/` alone, by both bundlers', () => {
    const config = withFougere();
    const [rule] = runWebpack(config).module.rules;

    expect(Object.keys(config.turbopack!.rules!)).toEqual(['**/entities/*.ts']);
    expect(rule.test.test('/shop/fronds/blog/entities/Post.ts')).toBe(true);
    expect(rule.test.test('/shop/fronds/blog/handlers/PostHandler.ts')).toBe(false);
  });
});

describe("the app's own webpack function", () => {
  it('runs first, and on the untouched config', () => {
    const seen: unknown[] = [];
    runWebpack(
      withFougere({
        webpack: (c: any) => {
          seen.push(Object.keys(c));

          return c;
        },
      }),
      { mode: 'production' },
    );

    expect(seen).toEqual([['mode']]);
  });

  it('keeps what it returned', () => {
    const result = runWebpack(
      withFougere({ webpack: (c: any) => ({ ...c, marker: 'kept' }) }),
    );
    expect(result.marker).toBe('kept');
  });

  it('is handed the context Next gives', () => {
    const userWebpack = vi.fn((c: any, _ctx: any) => c);
    runWebpack(withFougere({ webpack: userWebpack }));
    expect(userWebpack.mock.calls[0]![1]).toMatchObject({ isServer: true });
  });
});
