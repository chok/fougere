/**
 * `frond.config.ts` states an operation's contract.
 *
 * The façade consumes {@link OperationContract} and nothing else, so it has three
 * indistinguishable producers: a prefab DECLARES (`Crud.__ops`), the scan DERIVES from
 * source, config STATES. That is what makes the scan a convenience rather than a
 * dependency — and it is the only answer for an op the scan cannot see at all.
 */
import { scannedAppOptions } from '../src/index.js';
import { describe, it, expect, vi } from 'vitest';
import { join } from 'node:path';
import { createApp, createLocalRunner, FougereError } from '@fougere/core';
import type { InvocationContext, StorageFactory } from '@fougere/core';

const root = join(import.meta.dirname, 'fixtures-config-contract');

function noteStorage() {
  const row = {
    id: 'note-1',
    title: 'Titre',
    body: 'Le corps',
    ownerId: 'u1',
    createdAt: 'now',
  };
  const storage = {
    list: vi.fn(async () => [row]),
    findById: vi.fn(async () => row),
    create: vi.fn(async () => row),
    update: vi.fn(async () => row),
    delete: vi.fn(async () => true),
    output: vi.fn(() => storage),
  };

  return storage;
}

async function boot() {
  const app = await createApp({
    ...(await scannedAppOptions(root)),
    storageFactory: vi.fn(() => noteStorage()) as unknown as StorageFactory,
  });

  return { app, run: createLocalRunner(app) };
}

const call = (over: Partial<InvocationContext> = {}): InvocationContext => ({
  params: {},
  query: {},
  input: undefined,
  state: {},
  ...over,
});

describe('config states a contract the scan could not derive', () => {
  it('names the validator for an input the scan could only see as an object', async () => {
    const { app, run } = await boot();

    const ok = await run(
      { address: 'note', op: 'retitle' },
      call({ input: { title: 'Neuf' } }),
    );
    expect((ok as Record<string, unknown>).title).toBe('Neuf');

    await app.dispose();
  });

  it('and that validator REFUSES — the config input is enforced, not decorative', async () => {
    const { app, run } = await boot();

    // `title` is `text({ min: 1 })`, and `input` is not in the declared view.
    await expect(
      run({ address: 'note', op: 'retitle' }, call({ input: { title: '' } })),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });

    await expect(
      run(
        { address: 'note', op: 'retitle' },
        call({ input: { title: 'Ok', input: 'intrus' } }),
      ),
    ).rejects.toThrow(/Unknown field/);

    await app.dispose();
  });
});

describe('config declares an op the scan never saw', () => {
  it('puts it on the façade — the answer for a method inherited from an installed base', async () => {
    const { app, run } = await boot();

    const facade = app.resolve<Record<string, unknown>>('Facade<NoteHandler>');
    expect(Object.keys(facade)).toContain('archive');

    const out = await run(
      { address: 'note', op: 'archive' },
      call({ params: { id: 'note-9' } }),
    );
    expect(out).toEqual({ id: 'note-9', archived: true });

    await app.dispose();
  });

  it('binds its arguments from the stated plan, not from a guess on the name', async () => {
    const { app, run } = await boot();

    await expect(run({ address: 'note', op: 'archive' }, call())).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      message: 'id: Required',
    });

    await app.dispose();
  });
});

describe('an op nobody declared stays unreachable', () => {
  it('config adds ops, it does not open the whole prototype', async () => {
    const { app, run } = await boot();

    await expect(
      run({ address: 'note', op: 'constructor' }, call()),
    ).rejects.toBeInstanceOf(FougereError);
    await expect(run({ address: 'note', op: 'toString' }, call())).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });

    await app.dispose();
  });
});
