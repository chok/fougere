/**
 * A handler built on `Crud<E>` serves the five methods it inherits, read off the types of the
 * package it imports — inside this workspace, and from an installed app written in JavaScript,
 * whose `@extends {Crud<Note>}` is all the scan has. The façade judges what each one takes.
 */
import { scannedAppOptions } from '../src/index.js';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createApp, createLocalRunner } from '@fougere/core';
import type { InvocationContext, StorageFactory } from '@fougere/core';

const packagesDir = join(import.meta.dirname, '..', '..');
const coreDist = join(packagesDir, 'core', 'dist', 'index.js');
const schemaDist = join(packagesDir, 'schema', 'dist', 'index.js');

/** A storage that realises and never validates — like the real one. */
function spyStorage() {
  const rows: Record<string, unknown>[] = [];
  const storage = {
    rows,
    list: vi.fn(async () => ({ data: rows })),
    findById: vi.fn(async (id: string) => rows.find((r) => r.id === id)),
    create: vi.fn(async (input: Record<string, unknown>) => {
      const row = { id: 'generated', ...input };
      rows.push(row);

      return row;
    }),
    update: vi.fn(async (id: string, input: Record<string, unknown>) => ({
      id,
      ...input,
    })),
    delete: vi.fn(async () => true),
    output: () => storage,
  };

  return storage;
}

async function boot(root: string) {
  const storage = spyStorage();
  const storageFactory: StorageFactory = vi.fn(
    () => storage,
  ) as unknown as StorageFactory;
  const app = await createApp({ ...(await scannedAppOptions(root)), storageFactory });

  return { app, storage, run: createLocalRunner(app) };
}

const call = (input: unknown): InvocationContext => ({
  params: {},
  query: {},
  input,
  state: {},
});

/**
 * A project as an installed app really looks: outside any pnpm workspace, with
 * Fougere reached by a path the AST parser does not follow. Written in JS so no
 * transform stands between the scanner and the file.
 */
function writeInstalledApp(): string {
  const root = mkdtempSync(join(tmpdir(), 'fougere-installed-'));
  const frond = join(root, 'fronds', 'shop');
  mkdirSync(join(frond, 'entities'), { recursive: true });
  mkdirSync(join(frond, 'handlers'), { recursive: true });

  writeFileSync(
    join(frond, 'entities', 'Note.js'),
    `
import { entity, primary, text, readOnly, created } from ${JSON.stringify(schemaDist)};
export default class Note extends entity({
  id: primary(),
  title: text(),
  ownerId: readOnly(text({ default: 'nobody' })),
  createdAt: created(),
}) {}
`,
  );
  writeFileSync(
    join(frond, 'handlers', 'NoteHandler.js'),
    `
import { Crud } from ${JSON.stringify(coreDist)};
import Note from '../entities/Note.js';
/** @extends {Crud<Note>} */
export default class NoteHandler extends Crud {}
`,
  );
  // What an install puts there: the file the scan writes imports both packages.
  mkdirSync(join(root, 'node_modules', '@fougere'), { recursive: true });
  for (const name of ['core', 'schema'])
    symlinkSync(join(packagesDir, name), join(root, 'node_modules', '@fougere', name));

  return root;
}

describe('inside the workspace, the scan discovers the inherited ops', () => {
  it('resolves the heritage clause and finds the five', async () => {
    const { app } = await boot(join(import.meta.dirname, 'fixtures-crud'));
    expect(app.fronds[0].handlers[0].operations.size).toBe(5);
    await app.dispose();
  });
});

describe("as an installed app written in JavaScript — the scan reads the package's types", () => {
  let root: string;
  beforeAll(() => {
    root = writeInstalledApp();
  });
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('finds the five a Crud handler inherits, each designating its row by the primary', async () => {
    const { app } = await boot(root);
    const ops = app.fronds[0].handlers[0].operations;
    expect([...ops.keys()].sort()).toEqual([
      'create',
      'delete',
      'findById',
      'list',
      'update',
    ]);
    expect(ops.get('findById')!.binding).toEqual([
      {
        name: 'id',
        source: {
          kind: 'param',
          name: 'id',
          shape: { type: 'string' },
          field: { entity: 'Note', name: 'id' },
          identifies: 'Note',
        },
        optional: false,
      },
    ]);
    expect(Object.keys(app.resolve('Facade<NoteHandler>') as object).sort()).toEqual([
      'create',
      'delete',
      'findById',
      'list',
      'update',
    ]);
    await app.dispose();
  });

  it('refuses a read-only field supplied at create', async () => {
    const { app, storage, run } = await boot(root);

    await expect(
      run(
        { address: 'note', op: 'create' },
        call({ title: 'hello', ownerId: 'someone-else' }),
      ),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      message: expect.stringContaining('Read-only'),
    });

    expect(storage.create).not.toHaveBeenCalled();
    await app.dispose();
  });

  it('refuses a key outside the contract at create (mass assignment)', async () => {
    const { app, storage, run } = await boot(root);

    await expect(
      run({ address: 'note', op: 'create' }, call({ title: 'hello', isAdmin: true })),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      message: expect.stringContaining('Unknown field'),
    });

    expect(storage.create).not.toHaveBeenCalled();
    await app.dispose();
  });

  it('refuses an immutable field re-supplied in a patch', async () => {
    const { app, storage, run } = await boot(root);

    await expect(
      run(
        { address: 'note', op: 'update' },
        { ...call({ id: 'forged', title: 'x' }), params: { id: 'note-1' } },
      ),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      message: expect.stringContaining('Immutable'),
    });

    expect(storage.update).not.toHaveBeenCalled();
    await app.dispose();
  });

  it('lets a legal create through, untouched', async () => {
    const { app, storage, run } = await boot(root);

    const created = await run(
      { address: 'note', op: 'create' },
      call({ title: 'hello' }),
    );

    expect(storage.create).toHaveBeenCalledWith({ title: 'hello' });
    expect(created).toMatchObject({ title: 'hello' });
    await app.dispose();
  });

  it('leaves a partial patch legal — an unsent field is untouched', async () => {
    const { app, storage, run } = await boot(root);

    await run(
      { address: 'note', op: 'update' },
      { ...call({ title: 'renamed' }), params: { id: 'note-1' } },
    );

    expect(storage.update).toHaveBeenCalledWith('note-1', { title: 'renamed' });
    await app.dispose();
  });
});

describe('the façade answers what it declares, and nothing JS lends it', () => {
  let root: string;
  beforeAll(() => {
    root = writeInstalledApp();
  });
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it.each(['constructor', 'toString', 'valueOf', '__proto__', 'hasOwnProperty'])(
    'refuses %s — inherited from Object, never declared',
    async (op) => {
      const { app, run } = await boot(root);
      await expect(run({ address: 'note', op }, call(undefined))).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
      await app.dispose();
    },
  );

  it('leaves an entity with no façade out of the identity card', async () => {
    const { app, run } = await boot(root);
    const card = (await run({ address: 'rpc', op: 'discover' }, call(undefined))) as {
      fronds: { facades: { name: string; ops: string[] }[] }[];
    };
    // Note has a handler, so it is hosted; every listed entity must be callable.
    const listed = card.fronds.flatMap((f) => f.facades);
    expect(listed.map((e) => e.name)).toEqual(['note']);
    expect(listed.every((e) => e.ops.length > 0)).toBe(true);
    await app.dispose();
  });
});
