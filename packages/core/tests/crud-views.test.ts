/**
 * An op emits the view it answers.
 *
 * A handler extending the view (`Repository<NoteCard>`) reads through it, so an op needing the full
 * row breaks. An op answering a view is a question of its own instead — `cards()` — while the storage
 * keeps handing full rows (validators read every field), and the façade projects that op's result
 * onto the view it declared.
 */
import fronds from './fixtures-crud-views/fronds.js';
import { describe, it, expect, vi } from 'vitest';
import { createApp, createLocalRunner } from '../src/index.js';
import type { StorageFactory } from '../src/index.js';
import type { InvocationContext } from '../src/wire/InvocationContext.js';

/** A storage that realises and never validates — it always hands back the FULL row. */
function fullRowStorage() {
  const row = {
    id: 'note-1',
    title: 'Titre',
    body: 'Le corps entier',
    ownerId: 'u1',
    createdAt: 'now',
  };
  const storage = {
    row,
    // `ListResult` IS an array — the real storage returns rows, not an envelope.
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
  const storage = fullRowStorage();
  const app = await createApp({
    fronds,
    storageFactory: vi.fn(() => storage) as unknown as StorageFactory,
  });

  return { app, storage, run: createLocalRunner(app) };
}

const call = (): InvocationContext => ({
  params: { id: 'note-1' },
  query: {},
  input: undefined,
  state: {},
});

describe('a view named for one op', () => {
  it('projects that op onto its view — the index ships cards', async () => {
    const { app, run } = await boot();

    const { items: rows } = (await run({ address: 'note', op: 'cards' }, call())) as {
      items: Record<string, unknown>[];
    };

    expect(Object.keys(rows[0]!).sort()).toEqual(['id', 'title']);
    await app.dispose();
  });

  it('leaves every other op on the entity — the full row still travels', async () => {
    const { app, run } = await boot();

    const note = (await run({ address: 'note', op: 'findById' }, call())) as Record<
      string,
      unknown
    >;

    expect(note.body).toBe('Le corps entier');
    await app.dispose();
  });

  it('does not scope the storage — a validator still reads the fields the view omits', async () => {
    const { app, storage } = await boot();

    // A handler extending the view calls .output(view) ; an op answering one must not.
    expect(storage.output).not.toHaveBeenCalled();
    await app.dispose();
  });
});

/**
 * A presenter's computed fields are an ADDITION to the entity's output — so they follow
 * the same rule as the entity's own fields: added where the output is open, absent where
 * the author closed it by naming a view. Naming the audience is what makes it closed.
 */
describe('a computed field meets the same boundary', () => {
  it('rides along on an op with no view — open is the default', async () => {
    const { app, run } = await boot();

    const note = (await run({ address: 'note', op: 'findById' }, call())) as Record<
      string,
      unknown
    >;

    expect(note.excerpt).toBe('Le ');
    await app.dispose();
  });

  it('stays out of an op that named its view — the author stated the list', async () => {
    const { app, run } = await boot();

    const { items: rows } = (await run({ address: 'note', op: 'cards' }, call())) as {
      items: Record<string, unknown>[];
    };

    expect(Object.keys(rows[0]!).sort()).toEqual(['id', 'title']);
    expect(rows[0]).not.toHaveProperty('excerpt');
    await app.dispose();
  });
});
