/** What a host started by `fougere serve` answers to the other commands, and how it stops. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { identityFromEnv } from '@fougere/core';
import { createHttpTransport } from '@fougere/transport-http/client';
import { generateKeyPair, issueGrant } from '@fougere/core/node';
import { bin, copyOf, fougere } from './terminal.js';

const URL_OF_BACK = 'http://127.0.0.1:4698';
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

async function serving(env: Record<string, string>) {
  const child = spawn(process.execPath, [bin, 'serve', 'back'], { cwd: project, env: { ...process.env, ...env } });
  await new Promise<void>((ready) => child.stdout.on('data', (chunk: Buffer) => { if (chunk.includes('Ctrl-C')) ready(); }));

  return { child, exited: once(child, 'exit') as Promise<[number | null]> };
}

it('answers a signed caller, and finishes a running call before it stops', async () => {
  const { child, exited } = await serving({ FOUGERE_ROOT_KEY: text(root.publicKey) });

  const [synced, unsigned, read] = await Promise.all([
    fougere(project, ['sync', 'mail', '--from', URL_OF_BACK], signed),
    fougere(project, ['sync', 'mail', '--from', URL_OF_BACK]),
    fougere(project, ['devtools', '--url', URL_OF_BACK, '--json'], signed),
  ]);
  expect(synced).toMatchObject({ code: 0 });
  expect(synced.stdout).toContain('Letter');
  expect(unsigned.code).toBe(1);
  expect(read.stdout).toContain("Unknown rpc operation 'calls'");

  const host = createHttpTransport(URL_OF_BACK, await identityFromEnv(signed));
  const running = host({ address: 'letter', op: 'slow' }, { params: {}, query: {}, input: undefined, state: {} });
  await new Promise((resolve) => setTimeout(resolve, 300));
  child.kill('SIGTERM');

  expect(await running).toBe('done');
  expect((await exited)[0]).toBe(0);
}, 30_000);

it('leaves an index.ts it did not write', async () => {
  const index = join(project, 'fronds/blog/index.ts');
  await writeFile(index, 'export const mine = 1;\n');

  const { code, stdout } = await fougere(project, ['build-frond', 'blog']);

  expect(code).toBe(1);
  expect(stdout).toContain('fronds/blog/index.ts is yours');
  expect(await readFile(index, 'utf8')).toBe('export const mine = 1;\n');
});
