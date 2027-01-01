/** A real Vite server over a real project: what it answers in development, and what a change does. */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureFougere, releaseFougere } from '@fougere/app';
import { createServer, type InlineConfig, type ViteDevServer } from 'vite';
import { fougere } from '../src/index.js';

let root: string;
let server: ViteDevServer;

const write = (file: string, text: string) => {
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), text);
};
const saying = (word: string) =>
  write(
    'fronds/blog/handlers/GreetHandler.ts',
    `export default class GreetHandler { async read(): Promise<string> { return '${word}'; } }`,
  );

async function start(config: InlineConfig = {}): Promise<void> {
  server = await createServer({
    configFile: false,
    root: join(root, 'app'),
    logLevel: 'silent',
    server: { port: 0, host: '127.0.0.1' },
    plugins: [fougere()],
    ...config,
  });
  await server.listen();
}
const at = (path: string, init?: RequestInit) =>
  fetch(
    `http://127.0.0.1:${(server.httpServer!.address() as AddressInfo).port}${path}`,
    init,
  );
const call = async (method: string) => {
  const answer = await at('/_fougere/call', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: {} }),
  });

  return ((await answer.json()) as { result?: unknown }).result;
};

beforeEach(() => {
  configureFougere({});
  vi.stubEnv('NODE_ENV', 'development');
  for (const method of ['info', 'warn', 'error'] as const)
    vi.spyOn(console, method).mockImplementation(() => {});
  root = realpathSync(mkdtempSync(join(import.meta.dirname, '.project-')));
  write('app/index.html', '<h1>The page</h1>');
  write(
    'fougere.config.ts',
    "import '@fougere/adapter-rest';\nexport default { protocols: { rest: {} } };\n",
  );
  saying('hello');
});
afterEach(async () => {
  await server.close();
  await releaseFougere();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

describe('Vite in development', () => {
  it('answers REST when it serves the pages itself, and its pages beside', async () => {
    await start();

    expect(await (await at('/api/blog/greets/read')).text()).toContain('hello');
    expect(await (await at('/')).text()).toContain('The page');
  });

  it('leaves REST to the routes of a framework that has its own', async () => {
    await start({ appType: 'custom' });

    expect((await at('/api/blog/greets/read')).status).toBe(404);
    expect(await call('greet.read')).toBe('hello');
  });

  it('serves what a file says now, and a frond written since', async () => {
    await start();
    expect(await call('greet.read')).toBe('hello');

    saying('bonjour');
    await vi.waitFor(async () => expect(await call('greet.read')).toBe('bonjour'), {
      timeout: 5_000,
      interval: 50,
    });
    write(
      'fronds/notes/handlers/NoteHandler.ts',
      "export default class NoteHandler { async read(): Promise<string> { return 'a note'; } }",
    );
    await vi.waitFor(async () => expect(await call('note.read')).toBe('a note'), {
      timeout: 5_000,
      interval: 50,
    });
  });

  it('serves again once a file that could not be read is repaired', async () => {
    write('fronds/blog/handlers/GreetHandler.ts', 'export default class {{{');
    await start();
    expect(await call('greet.read')).toBeUndefined();

    saying('repaired');
    await vi.waitFor(async () => expect(await call('greet.read')).toBe('repaired'), {
      timeout: 5_000,
      interval: 50,
    });
  });
}, 30_000);
