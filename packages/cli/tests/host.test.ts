/** What a host started by `fougere serve` answers to the other commands, and how it stops. */
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { identityFromEnv } from '@fougere/core';
import { createHttpTransport } from '@fougere/transport-http/client';
import { generateKeyPair, issueGrant } from '@fougere/core/node';
import { bin, copyOf, fougere } from './terminal.js';

const text = (pem: string) => Buffer.from(pem).toString('base64');
const root = generateKeyPair();
const caller = generateKeyPair();
const signed = {
  FOUGERE_KEY: text(caller.privateKey),
  FOUGERE_GRANT: issueGrant(root.privateKey, 'shop', caller.publicKey),
};

let project: string;
beforeAll(async () => {
  project = await copyOf('fixtures-call');
  await fougere(project, ['build']);
});
afterAll(() => rm(project, { recursive: true, force: true }));

let host: ChildProcess | undefined;
afterEach(() => {
  host?.kill('SIGKILL');
});

/** Starts the process on a free port, and gives where it answers. */
async function serving(
  env: Record<string, string>,
  typed: readonly string[] = ['serve', 'back'],
  cwd = project,
) {
  const child = (host = spawn(process.execPath, [bin, ...typed, '--port', '0'], {
    cwd,
    env: { ...process.env, ...env },
  }));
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

  return {
    child,
    url,
    printed: () => printed,
    exited: once(child, 'exit') as Promise<[number | null]>,
  };
}

it('answers a signed caller, and finishes a running call before it stops', async () => {
  const { child, url, exited } = await serving({
    FOUGERE_ROOT_KEY: text(root.publicKey),
  });

  const [synced, unsigned, read] = await Promise.all([
    fougere(project, ['sync', 'mail', '--from', url], signed),
    fougere(project, ['sync', 'mail', '--from', url]),
    fougere(project, ['logs', '--url', url, '--json'], signed),
  ]);
  expect(synced).toMatchObject({ code: 0 });
  expect(synced.stdout).toContain('Letter');
  expect(unsigned.code).toBe(1);
  expect(read.stdout).toContain(
    'it keeps no calls: add calls() of @fougere/calls to platform:',
  );

  const remote = createHttpTransport(url, await identityFromEnv(signed));
  const running = remote(
    { address: 'letter', op: 'slow' },
    { params: {}, query: {}, input: undefined, state: {} },
  );
  await new Promise((resolve) => setTimeout(resolve, 300));
  child.kill('SIGTERM');

  expect(await running).toBe('done');
  expect((await exited)[0]).toBe(0);
}, 90_000);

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
    const greet = () =>
      createHttpTransport(url)(
        { address: 'customer', op: 'greet' },
        { params: {}, query: {}, input: undefined, state: {} },
      );
    expect(await greet()).toBe('hello');

    await writeFile(
      handler,
      (await readFile(handler, 'utf8')).replace('hello', 'goodbye'),
    );
    await vi.waitFor(() => expect(printed()).toContain('reloaded'), 40_000);

    expect(await greet()).toBe('goodbye');
  } finally {
    host?.kill('SIGKILL');
    await rm(root, { recursive: true, force: true });
  }
}, 90_000);

it('boots again when the config changes, and once a migration brings the database up to date', async () => {
  const root = await copyOf('fixtures-migrate');
  try {
    const entity = (fields: string) =>
      writeFile(
        join(root, 'fronds/blog/entities/Post.ts'),
        `import { entity, primary, text } from '@fougere/schema';\nexport default class Post extends entity({ id: primary(), ${fields} }) {}\n`,
      );
    await entity('body: text()');
    await fougere(root, ['migrate', '--latest', '--apply']);
    const { printed } = await serving({}, ['dev'], root);

    await writeFile(
      join(root, 'fougere.config.ts'),
      `${await readFile(join(root, 'fougere.config.ts'), 'utf8')}\n// changed\n`,
    );
    await vi.waitFor(() => expect(printed()).toContain('reloaded in'), 40_000);

    await entity("body: text(), kind: text({ default: 'news' })");
    await vi.waitFor(() => expect(printed()).toContain('schema-behind'), 40_000);
    await fougere(root, ['migrate', '--latest', '--apply']);
    await vi.waitFor(
      () => expect(printed().match(/reloaded in/g)).toHaveLength(2),
      40_000,
    );
    expect(printed().match(/reload refused/g)).toHaveLength(1);
  } finally {
    host?.kill('SIGKILL');
    await rm(root, { recursive: true, force: true });
  }
}, 40_000);

it.each([
  ['dev', []],
  ['serve', ['build']],
])(
  '%s reads the config once: it may name an entity, and a source of the project',
  async (command, before) => {
    const root = await copyOf('fixtures-cycle');
    try {
      await writeFile(
        join(root, 'fougere.config.ts'),
        `import Customer from './fronds/shop/entities/Customer.js';
console.log('config read', Customer.name);
export default { sources: { main: { type: 'box' } } };
`,
      );
      await mkdir(join(root, 'fronds/shop/vocabulary'));
      await writeFile(
        join(root, 'fronds/shop/vocabulary/box.ts'),
        `import { Sources } from '@fougere/core';
import { Format } from '@fougere/schema';
export const box = Sources.term('box', { format: Format.object('box').key('type', Format.tokens(['box'])).closed(), open: () => Sources.open({ type: 'memory' }, 'sources.main') });
`,
      );
      for (const one of before)
        expect(await fougere(root, [one])).toMatchObject({ code: 0 });
      const { url, printed } = await serving({}, [command], root);

      expect(
        await createHttpTransport(url)(
          { address: 'customer', op: 'greet' },
          { params: {}, query: {}, input: undefined, state: {} },
        ),
      ).toBe('hello');
      expect(printed().match(/config read/g)).toHaveLength(1);
      if (command !== 'dev') return;

      await writeFile(
        join(root, 'fougere.config.ts'),
        `${await readFile(join(root, 'fougere.config.ts'), 'utf8')}\n// changed\n`,
      );
      await vi.waitFor(() => expect(printed()).toContain('reloaded in'), 40_000);
      expect(printed().match(/config read/g)).toHaveLength(2);
    } finally {
      host?.kill('SIGKILL');
      await rm(root, { recursive: true, force: true });
    }
  },
  40_000,
);
