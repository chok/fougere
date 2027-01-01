/**
 * `fougere check` — what does not hold in a project, read from its declarations and never by starting it:
 * a check that opened the database it looks at could write to it.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, utimesSync, writeFileSync } from 'node:fs';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import '@fougere/adapter-sql';
import CheckHandler from '../fronds/analysis/handlers/CheckHandler.js';
import ProjectScan from '../fronds/analysis/services/ProjectScan.js';

/**
 * The repo root, found rather than counted. This used to be three `..` from the
 * test file, which encoded how deep the package sat — so moving `cli/` into a
 * family made it resolve to `packages/demos/…`, and the test failed on an absent
 * directory instead of on the thing it checks.
 */
const repoRoot = ((d: string): string => {
  while (!existsSync(join(d, 'pnpm-workspace.yaml'))) d = dirname(d);

  return d;
})(import.meta.dirname);

const fixture = join(import.meta.dirname, 'fixtures-check');
const ambiguousInputFixture = join(
  repoRoot,
  'packages',
  'compiler',
  'tests',
  'fixtures-input-contract',
);
const check = () => new CheckHandler(new ProjectScan());

describe('check', () => {
  /**
   * A page imports its facade, so an ABSENT module fails to resolve and needs no finding. The
   * silent case is a module that is present and OLDER than the handlers it was read off: the
   * import resolves, and a renamed op compiles against a name nothing serves any more.
   */
  it('says nothing when no facade module was ever generated', async () => {
    const result = await check().execute({ root: fixture });

    expect(result.findings.find((f) => f.code === 'facade-stale')).toBeUndefined();
  });

  // On a COPY: the fixture is versioned, and `build.test.ts` copies it while this runs —
  // writing here made that copy fail on a `.fougere` that existed for some twenty milliseconds.
  it('names a facade module older than the handlers it was read off', async () => {
    const root = await mkdtemp(join(tmpdir(), 'fougere-check-'));
    await cp(fixture, root, { recursive: true });
    const generated = join(root, '.fougere', 'facade.generated.ts');
    mkdirSync(dirname(generated), { recursive: true });
    writeFileSync(generated, '// stale\n');
    utimesSync(generated, new Date(0), new Date(0));

    const result = await check().execute({ root });

    expect(result.findings.find((f) => f.code === 'facade-stale')?.message).toContain(
      'older than the handlers',
    );
  });

  it('names a Worker that keeps state without nodejs_compat, and says nothing once it has it', async () => {
    const root = await mkdtemp(join(tmpdir(), 'fougere-check-'));
    await cp(fixture, root, { recursive: true });
    writeFileSync(
      join(root, 'fougere.config.ts'),
      'export default { state: { cart: { cookie: {} } } };\n',
    );
    writeFileSync(
      join(root, 'wrangler.jsonc'),
      '{ "main": "dist/worker.mjs", "compatibility_flags": [] }\n',
    );

    const without = await check().execute({ root });
    writeFileSync(
      join(root, 'wrangler.jsonc'),
      '{ "main": "dist/worker.mjs", "compatibility_flags": ["nodejs_compat"] }\n',
    );
    const withFlag = await check().execute({ root });

    expect(
      without.findings.find((f) => f.code === 'state-without-async-context')?.subject,
    ).toBe('cart');
    expect(
      withFlag.findings.find((f) => f.code === 'state-without-async-context'),
    ).toBeUndefined();
  });

  it("suit un extends vers une classe exportée par son nom, et compte ce qu'il a vu", async () => {
    const result = await check().execute({ root: fixture });

    expect(result.fronds).toBe(1);
    expect(result.handlers).toBe(1);

    // `BaseReporting` est exportée par son nom, pas en `default`. Le checker résout le
    // symbole quel que soit son mode d'export, donc il n'y a plus d'extends à signaler.
    expect(result.findings.find((f) => f.code === 'heritage-unresolved')).toBeUndefined();
  });

  it('reports an adapter name no dependency answers to, and names what it does answer to', async () => {
    const root = join(import.meta.dirname, 'fixtures-adapter-name');
    const result = await check().execute({ root });

    const found = result.findings.filter((f) => f.code === 'unknown-adapter');
    expect(found.map((f) => f.message)).toEqual([
      expect.stringContaining('adapters: { sqll }'),
      expect.stringContaining('adapters: { mongo }'),
    ]);
    expect(found[0]?.message).toContain('(installed: sql)');
    expect(found[0]?.severity).toBe('warning');
    expect(found[0]?.subject).toBe('article');
  });

  it('reports a pattern that backtracks, finds it under an object, and leaves a plain one alone', async () => {
    const root = join(import.meta.dirname, 'fixtures-super-linear');
    const result = await check().execute({ root });

    const found = result.findings.filter((f) => f.code === 'super-linear-pattern');
    expect(found.map((f) => f.subject)).toEqual(['firm.code', 'firm.filing']);
    expect(found[0]?.severity).toBe('warning');
    expect(found[0]?.message).toContain('pattern: "^(a+)+$"');
  });

  it('ne signale rien sur une app du dépôt', async () => {
    // Le zéro ici ne dit pas « tout va bien » — il dit « aucun faux positif sur du
    // vrai code ». Un vérificateur qui crie au loup cesse d'être lu.
    const root = join(repoRoot, 'demos', 'multi-frond', 'remote-blog');
    const result = await check().execute({ root });

    expect(result.fronds).toBeGreaterThan(0);
    expect(result.findings).toEqual([]);
  });

  it('bloque sur chaque contrat d’entrée ambigu, quel que soit l’ordre', async () => {
    const result = await check().execute({ root: ambiguousInputFixture });
    const found = result.findings.filter((f) => f.code === 'input-contract-ambiguous');

    expect(found.map((f) => f.subject).sort()).toEqual([
      'TransferHandler.transfer',
      'TransferHandler.transferReversed',
    ]);
    expect(found.every((f) => f.severity === 'blocking')).toBe(true);
    expect(found[0]!.message).toMatch(/source: Account|destination: Ledger/);
  });
});

describe('check, on a project that would not start', () => {
  const cases = join(repoRoot, 'demos', 'boot-refusals', 'cases');
  const blocking = async (root: string) =>
    (await check().execute({ root })).findings
      .filter(({ severity }) => severity === 'blocking')
      .map(({ code }) => code);

  it.each([
    'port-implemented-twice',
    'aggregate-storage-reached',
    'transaction-entity-unknown',
    'frond-key-taken',
  ])('says %s, as the start does', async (code) => {
    expect(await blocking(join(cases, code))).toEqual([code]);
  });

  it('misses nothing an extension registers as the app rises', async () => {
    const root = await mkdtemp(join(repoRoot, 'packages', 'cli', 'tests', 'tmp-check-'));
    try {
      await cp(fixture, root, { recursive: true });
      writeFileSync(
        join(root, 'fougere.config.ts'),
        `
import { frond, LogLine } from '@fougere/core';
class KeepHandler { constructor(lines) { this.lines = lines; } async record() {} }
const binding = [{ name: 'line', optional: false, source: { kind: 'event', eventName: 'logLine' } }];
export default { platform: [{
  name: 'keep',
  fronds: [frond('keep', { handlers: [{ ctor: KeepHandler, deps: ['Lines'], operations: { record: { input: LogLine, binding } } }] })],
  up: (app) => { app.container.registerValue('Lines', []); },
}] };
`,
      );

      expect(await blocking(root)).toEqual([]);
    } finally {
      await rm(root, { recursive: true });
    }
  });

  it('names the driver a database needs and nobody installed, whatever else it finds', async () => {
    const root = await mkdtemp(join(tmpdir(), 'fougere-check-'));
    await cp(fixture, root, { recursive: true });
    writeFileSync(
      join(root, 'fougere.config.ts'),
      "export default { sources: { main: { type: 'pg', url: process.env.NOWHERE } } };\n",
    );
    const codes = async () =>
      (await check().execute({ root })).findings
        .filter(({ code }) => code === 'driver-missing')
        .map(({ message }) => message);

    expect(await codes()).toEqual([expect.stringContaining('Install it: pnpm add pg')]);
    mkdirSync(join(root, 'apps/web/node_modules/pg'), { recursive: true });
    writeFileSync(join(root, 'apps/web/node_modules/pg/index.js'), '');
    expect(await codes()).toEqual([]);
    await rm(root, { recursive: true });
  });

  it('opens no source and asks for no variable of the environment', async () => {
    const root = await mkdtemp(join(repoRoot, 'packages', 'cli', 'tests', 'tmp-check-'));
    try {
      await cp(join(cases, 'port-implemented-twice'), root, { recursive: true });
      writeFileSync(
        join(root, 'fougere.config.ts'),
        "import '@fougere/adapter-sql';\n" +
          "export default { sources: { main: { type: 'sqlite', path: 'shop.db' }, stats: { type: 'pg', url: process.env.NO_SUCH_URL, rows: [] } } };\n",
      );

      expect(await blocking(root)).toEqual(['driver-missing', 'port-implemented-twice']);
      expect(existsSync(join(root, 'shop.db'))).toBe(false);
    } finally {
      await rm(root, { recursive: true });
    }
  });
});

describe('check, on a project that states its fronds by hand', () => {
  const stated = join(import.meta.dirname, 'fixtures-check-statement');

  it('names a public method fronds.ts does not list, and never a private one', async () => {
    const result = await check().execute({ root: stated });
    const unstated = result.findings
      .filter((f) => f.code === 'operation-unstated')
      .map((f) => f.subject);

    expect(unstated).toEqual(['ArticleHandler.archive']);
  });

  it('names a handler fronds.ts never states', async () => {
    const result = await check().execute({ root: stated });

    expect(
      result.findings.filter((f) => f.code === 'handler-unstated').map((f) => f.subject),
    ).toEqual(['WireHandler']);
  });
});
