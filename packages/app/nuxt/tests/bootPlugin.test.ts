import { runInNewContext } from 'node:vm';
import { createJiti } from 'jiti';
import { describe, it, expect, vi } from 'vitest';
import { configIn, generateBootPlugin } from '../src/module.js';
import { frond, type FougereConfig } from '@fougere/core';

async function runPlugin(source: string, fileConfig?: FougereConfig) {
  const configureFougere = vi.fn<(options: { config: FougereConfig }) => void>();
  const resolveStorage = vi.fn(() => ({}));
  const modules = {
    'nitropack/runtime': { defineNitroPlugin: (setup: unknown) => setup },
    '/app/boot': { configureFougere },
    '/app/fronds': [],
    '/app/fougere.config': fileConfig,
    '@fougere/defaults': { resolveStorage },
  };
  const plugin = createJiti(import.meta.url).transform({ source });
  const setup = runInNewContext(`${plugin}\nexports.default`, {
    exports: {},
    require: (name: keyof typeof modules) => modules[name],
  });
  await setup({ hooks: { hook: vi.fn() } });

  return { configs: configureFougere.mock.calls.map(([options]) => options.config), resolveStorage };
}

describe('generateBootPlugin — the project config', () => {
  const config = {
    state: { cart: { cookie: { maxAge: 3600 } } },
    conventions: { scope: '@shop' },
    maxBodyBytes: 4096,
    server: { use: [] },
  } as unknown as FougereConfig;

  it('hands all module options to the app when there is no config file', async () => {
    const plugin = generateBootPlugin(config, [], '/app/boot');
    const { configs } = await runPlugin(plugin);

    expect(configs).toEqual([config]);
  });

  it('hands the whole file to the app with module options taking precedence', async () => {
    const file = { ...config, server: { use: [() => new Response()] } };
    const options = { maxBodyBytes: 8192 };
    const plugin = generateBootPlugin(
      { ...file, ...options }, [], '/app/boot', undefined, undefined, undefined,
      '/app/fougere.config.ts', undefined, options,
    );
    const { configs } = await runPlugin(plugin, file);

    expect(configs).toEqual([{ ...file, ...options }]);
  });

  it('opens the same sources the module options give the app', async () => {
    const file = { sources: { main: {} } } as unknown as FougereConfig;
    const options = { sources: { archive: {} } } as unknown as FougereConfig;
    const plugin = generateBootPlugin(
      { ...file, ...options }, [], '/app/boot', undefined, undefined, '/w',
      '/app/fougere.config.ts', undefined, options,
    );
    const { configs, resolveStorage } = await runPlugin(plugin, file);

    expect(configs).toEqual([options, options]);
    expect(resolveStorage).toHaveBeenCalledWith(options.sources, '/w');
  });
});

/**
 * `sources:` passes straight through to resolveStorage(), the single place that reads it — this
 * host never re-derives a path, a type or a default.
 */
describe('generateBootPlugin — sources pass through', () => {
  it('no sources: names no engine — the host resolves memory, the same as every other host', () => {
    const out = generateBootPlugin({} as FougereConfig, [], '@fougere/nuxt/fougereApp');

    expect(out).not.toContain('resolveStorage');
    expect(out).not.toContain('sqlite');
  });

  it('carries each entry through unchanged — no path override', () => {
    const out = generateBootPlugin(
      { sources: { main: { type: 'sqlite', path: '.data/site.db' } } } as unknown as FougereConfig,
      [],
      '@fougere/nuxt/fougereApp',
    );

    expect(out).toContain('resolveStorage({"main":{"type":"sqlite","path":".data/site.db"}})');
    expect(out).not.toContain(':memory:');
  });

  it('écrit la racine en littéral — le plugin tourne avec le répertoire de Nitro', () => {
    // Sans elle, `apps/nuxt` a fabriqué une SECONDE base vide à côté de lui pendant que
    // le workspace tenait la vraie, et l'app a servi un domaine vide avec un boot vert.
    const out = generateBootPlugin(
      { sources: { main: { type: 'sqlite', path: '.data/site.db' } } } as unknown as FougereConfig,
      [],
      '@fougere/nuxt/fougereApp',
      undefined,
      undefined,
      '/w',
    );

    expect(out).toContain('resolveStorage({"main":{"type":"sqlite","path":".data/site.db"}}, "/w")');
  });

  it('counts from the directory the server starts in, for a build', () => {
    // A build runs elsewhere: in an image `/repo/site` does not exist, and the boot refused on
    // `EACCES: mkdir '/repo/site/.data'` while the volume sat at `/app/.data`.
    const out = generateBootPlugin(
      { sources: { main: { type: 'sqlite', path: '.data/site.db' } } } as unknown as FougereConfig,
      [],
      '@fougere/nuxt/fougereApp',
      undefined,
      undefined,
      '/w',
      undefined,
      null,
    );

    expect(out).toContain('resolveStorage({"main":{"type":"sqlite","path":".data/site.db"}});');
  });

  it('carries a second source through — where a row lives is not the host\u2019s business either', () => {
    const out = generateBootPlugin(
      {
        sources: { main: {}, archive: { type: 'sqlite', path: '.data/archive.db', rows: ['Book'] } },
      } as unknown as FougereConfig,
      [],
      '@fougere/nuxt/fougereApp',
    );

    expect(out).toContain('resolveStorage({"main":{},"archive":{"type":"sqlite","path":".data/archive.db","rows":["Book"]}})');
  });

  /**
   * The plugin used to CLAIM the whole post-boot (`afterBoot`) to get its static-import
   * seeding, and its copy of the loop drifted — losing the storage fallback, in the one
   * copy that runs when you open the app. It now names the member it replaces.
   */
  it('hands the storage over whole, writes no schema, and names the member it replaces', () => {
    const out = generateBootPlugin(
      { sources: { main: {} } } as unknown as FougereConfig,
      [{ entityName: 'post', data: [], filePath: '/app/fronds/blog/seeds/post.ts' }] as never,
      '@fougere/nuxt/fougereApp',
    );

    expect(out).toContain('extensions: [');
    // The storage travels whole and the boot only READS the schema: nothing here migrates,
    // since writing it is `fougere migrate --apply`.
    expect(out).toContain('      storage,');
    expect(out).not.toContain('migrate');
    // And the seeding says which member it is, instead of taking over everything.
    expect(out).toContain("{ name: 'seeds', up: (app) => runSeeds(app, [");
    expect(out).not.toContain('afterBoot');
  });

});

describe('a storage that could not be opened', () => {
  it('states what it hosts before it tries, so a failure costs the storage alone', () => {
    // Measured on workerd: `resolveStorage` threw on a native driver, Nitro swallowed the
    // plugin whole, and the app came up with ZERO fronds and not a word. Two unrelated
    // facts were sharing one failure.
    const out = generateBootPlugin({ sources: { main: {} } } as never, [], '/app/boot', undefined, '/app/fronds.ts');

    // Both positions asserted present first: `indexOf` answers -1 for an absent needle,
    // and -1 is less than anything — this very assertion passed for that reason once.
    const stated = out.indexOf('configureFougere({');
    const opened = out.indexOf('resolveStorage({"main":{}})');
    expect(stated).toBeGreaterThan(-1);
    expect(opened).toBeGreaterThan(-1);
    expect(stated).toBeLessThan(opened);
  });

  it('reports it rather than dying quietly', () => {
    const out = generateBootPlugin({ sources: { main: {} } } as never, [], '/app/boot', undefined, '/app/fronds.ts');

    expect(out).toContain('try {');
    expect(out).toContain('storage could not be opened');
  });

  it('states what it hosts even when no storage is declared', () => {
    // The early return used to emit an empty plugin, which threw the scan away with the
    // storage — and an app with no database still has fronds.
    const out = generateBootPlugin({}, [], '/app/boot', undefined, '/app/fronds.ts');

    expect(out).toContain('configureFougere({ fronds,');
    expect(out).not.toContain('resolveStorage');
  });

  it('reads processes: off the config file when the server starts, so a url read from the environment is the server\'s', async () => {
    const out = generateBootPlugin(
      { processes: { catalog: { url: 'https://x.workers.dev', fronds: ['catalog'] } } },
      [], '/app/boot', undefined, '/app/fronds.ts', undefined, '/app/fougere.config.ts',
    );
    const file = { processes: { catalog: { url: 'https://catalog.example', fronds: ['catalog'] } } };
    const { configs } = await runPlugin(out, file);

    expect(out).toContain("import config from '/app/fougere.config';");
    expect(configs).toEqual([file]);
    expect(out).not.toContain('x.workers.dev');
  });

  it('carries `ports:`, or two realizations refuse the boot with the line that settles it written', () => {
    const out = generateBootPlugin(
      { ports: { Payment: 'FakePayment' } },
      [], '/app/boot', undefined, '/app/fronds.ts',
    );

    expect(out).toContain('"ports":{"Payment":"FakePayment"}');
  });
});

describe('generateBootPlugin — the app and what it states', () => {
  it('names the app it runs for, so it carries its own platform', () => {
    const out = generateBootPlugin({ sources: { main: {} } } as unknown as FougereConfig, [], '/app/boot', 'web');

    expect(out).toContain('app: "web",');
  });

  /**
   * A `fronds.ts` beside `fougere.config.ts` is the app stating what it hosts.
   *
   * The generated plugin imports the AUTHOR's file. No module of classes is emitted: one
   * used to be, and it re-stated what the classes already carry — signatures the checker
   * owns, operations `Crud` declares at runtime — while being imported by a path a bundler
   * treats as external, which broke `nuxt dev` in-process. It is the same facade
   * `configureFougere({ fronds })` opens for every host that is not Nuxt.
   */
  describe('when the app states its fronds', () => {
    it('imports the stated file and passes `fronds`', () => {
      const out = generateBootPlugin(
        { sources: { main: {} } } as unknown as FougereConfig, [], '/app/boot', undefined, '/app/fronds.ts');

      expect(out).toContain("import fronds, * as statement from '/app/fronds';");
      expect(out).toContain('configureFougere({');
      expect(out).toContain('fronds,');
      expect(out).toContain('vocabulary: statement.vocabulary,');
    });

    it('drops the extension a bundler would refuse to resolve', () => {
      const out = generateBootPlugin(
        { sources: { main: {} } } as unknown as FougereConfig, [], '/app/boot', undefined, '/app/fronds.mts');

      expect(out).toContain("import fronds, * as statement from '/app/fronds';");
    });

    it('configures even when the app states nothing, so the absence is answered', () => {
      // `hostedBy` names both keys and refuses. Skipping the call boots a silent app whose
      // every facade answers NOT_FOUND with nothing said.
      const out = generateBootPlugin({ sources: { main: {} } } as unknown as FougereConfig, [], '/app/boot');

      expect(out).toContain('configureFougere({');
      expect(out).not.toContain('import fronds');
    });
  });
  describe('a module key', () => {
    it('is handed over as the config file wrote it, since its options may hold a class', async () => {
      class Cart {}
      const file = {
        fronds: { shop: frond('shop', { providers: [Cart] }) },
        sources: { main: {} },
      } as unknown as FougereConfig;
      const out = generateBootPlugin(
        file, [], '/app/boot', undefined, undefined, undefined, '/app/fougere.config.ts');
      const { configs } = await runPlugin(out, file);

      expect(out).toContain("import config from '/app/fougere.config';");
      expect(configs).toEqual([file, file]);
    });

    it('opens the sources the config file holds when the server starts, not the ones the build read', () => {
      const out = generateBootPlugin(
        { sources: { main: { type: 'pg', url: 'postgres://build/app' } } } as unknown as FougereConfig,
        [], '/app/boot', undefined, undefined, '/w', '/app/fougere.config.ts');

      expect(out).toContain('resolveStorage(config.sources, "/w")');
      expect(out).not.toContain('postgres://build/app"}}, "/w")');
    });

    it('is handed over even when the app declares no storage', async () => {
      const out = generateBootPlugin(
        {} as FougereConfig, [], '/app/boot', undefined, undefined, undefined, '/app/fougere.config.ts');
      const file = { fronds: { shop: {} }, platform: [{ name: 'log' }], apps: { web: { platform: [] } } };
      const { configs } = await runPlugin(out, file);

      expect(configs).toEqual([file]);
    });
  });
});

describe('generateBootPlugin — a module key', () => {
  it('is imported by the bundle and handed to the loader, since nothing resolves it at runtime', () => {
    const out = generateBootPlugin(
      { fronds: { '@acme/mail': {}, './fronds/audit.ts': {} } } as FougereConfig,
      [], '/app/boot', undefined, undefined, '/app');

    expect(out).toContain("import * as module_0 from '@acme/mail';");
    expect(out).toContain("import * as module_1 from '/app/fronds/audit';");
    expect(out).toContain('const modules = { "@acme/mail": module_0, "./fronds/audit.ts": module_1 };');
    expect(out).toContain('setModuleLoader((id, options) =>');
  });
});

describe('generateBootPlugin — the modules it imports at build time', () => {
  it('imports a package a frond extends, though no key of fronds: writes it', () => {
    const out = generateBootPlugin(
      { fronds: { admin: { extends: '@fougere/admin/frond' } } } as unknown as FougereConfig,
      [],
      '@fougere/nuxt/fougereApp',
    );

    expect(out).toContain("import * as module_0 from '@fougere/admin/frond';");
    expect(out).toContain('"@fougere/admin/frond": module_0');
  });
});

describe('the module options of nuxt.config', () => {
  it('state the config, without the root they place the fronds by', () => {
    expect(configIn({ root: '../..', state: { cart: { cookie: {} } } } as never)).toEqual({ state: { cart: { cookie: {} } } });
  });

  it('refuse one that holds code, which JSON would hand over emptied', () => {
    expect(() => configIn({ platform: [{ name: 'log', up: () => undefined }] } as never)).toThrow(/fougere\.platform .*fougere\.config\.ts/);
  });
});
