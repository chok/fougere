/** What a host started by `fougere serve` answers to the other commands, and how it stops. */
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { identityFromEnv } from '@fougere/core';
import { createHttpTransport } from '@fougere/transport-http/client';
import { generateKeyPair, issueGrant } from '@fougere/core/node';
import { bin, copyOf, fougere } from './terminal.js';

const text = (pem: string) => Buffer.from(pem).toString('base64');
const root = generateKeyPair();
const caller = generateKeyPair();
const signed = { FOUGERE_KEY: text(caller.privateKey), FOUGERE_GRANT: issueGrant(root.privateKey, 'shop', caller.publicKey) };

let project: string;
beforeAll(async () => {
  project = await copyOf('fixtures-call');
  await fougere(project, ['build']);
});
afterAll(() => rm(project, { recursive: true, force: true }));

let host: ChildProcess | undefined;
afterEach(() => { host?.kill('SIGKILL'); });

/** Starts the process on a free port, and gives where it answers. */
async function serving(env: Record<string, string>, typed: readonly string[] = ['serve', 'back'], cwd = project) {
  const child = host = spawn(process.execPath, [bin, ...typed, '--port', '0'], { cwd, env: { ...process.env, ...env } });
  let printed = '';
  const url = await new Promise<string>((ready, refuse) => {
    const read = (chunk: Buffer) => {
      printed += String(chunk);
      const found = /http:\/\/127\.0\.0\.1:\d+/.exec(printed)?.[0];
      if (found && printed.includes('Ctrl-C')) ready(found);
    };
    child.stdout.on('data', read);
    child.stderr.on('data', read);
    child.once('exit', () => refuse(new Error(printed)));
  });

  return { child, url, printed: () => printed, exited: once(child, 'exit') as Promise<[number | null]> };
}

it('answers a signed caller, and finishes a running call before it stops', async () => {
  const { child, url, exited } = await serving({ FOUGERE_ROOT_KEY: text(root.publicKey) });

  const [synced, unsigned, read] = await Promise.all([
    fougere(project, ['sync', 'mail', '--from', url], signed),
    fougere(project, ['sync', 'mail', '--from', url]),
    fougere(project, ['logs', '--url', url, '--json'], signed),
  ]);
  expect(synced).toMatchObject({ code: 0 });
  expect(synced.stdout).toContain('Letter');
  expect(unsigned.code).toBe(1);
  expect(read.stdout).toContain("Unknown rpc operation 'calls'");

  const remote = createHttpTransport(url, await identityFromEnv(signed));
  const running = remote({ address: 'letter', op: 'slow' }, { params: {}, query: {}, input: undefined, state: {} });
  await new Promise((resolve) => setTimeout(resolve, 300));
  child.kill('SIGTERM');

  expect(await running).toBe('done');
  expect((await exited)[0]).toBe(0);
}, 30_000);

it('leaves an index.ts it did not write', async () => {
  const index = join(project, 'fronds/blog/index.ts');
  await writeFile(index, 'export const mine = 1;\n');

  const { code, stderr } = await fougere(project, ['pack', 'blog']);

  expect(code).toBe(1);
  expect(stderr).toContain('fronds/blog/index.ts is yours');
  expect(await readFile(index, 'utf8')).toBe('export const mine = 1;\n');
});

it('dev starts two entities that name each other, and answers what a file says once changed', async () => {
  const root = await copyOf('fixtures-cycle');
  const handler = join(root, 'fronds/shop/handlers/CustomerHandler.ts');
  try {
    const { url, printed } = await serving({}, ['dev'], root);
    const greet = () => createHttpTransport(url)({ address: 'customer', op: 'greet' }, { params: {}, query: {}, input: undefined, state: {} });
    expect(await greet()).toBe('hello');

    await writeFile(handler, (await readFile(handler, 'utf8')).replace('hello', 'goodbye'));
    await vi.waitFor(() => expect(printed()).toContain('reloaded'), 10_000);

    expect(await greet()).toBe('goodbye');
  } finally {
    host?.kill('SIGKILL');
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);
