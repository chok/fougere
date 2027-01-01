/**
 * What leaves a façade is what a client may read.
 *
 * The validator refuses on the way in, the egress omits on the way out. A handler
 * may legitimately read a write-only field (verifying a password); the result
 * that crosses the façade must not carry it — to a browser or to another frond.
 */
import { describe, it, expect, vi } from 'vitest';
import { entity, primary, text, writeOnly } from '@fougere/schema';
import { createApp, createLocalRunner, Crud, frond } from '../src/index.js';
import { op, crud } from './contract.js';
import type { StorageFactory } from '../src/index.js';
import { OutputView } from '../src/dispatch/OutputView.js';
import { PresenterExecutor } from '../src/module/presenter/PresenterExecutor.js';

const SECRET = '$2b$10$SUPERSECRET';
const row = { id: 'a1', label: 'prod key', passwordHash: SECRET };

class Secret extends entity({
  id: primary(),
  label: text(),
  passwordHash: writeOnly(text()),
}) {}

class SecretHandler extends Crud<Secret> {
  /** A handler legitimately reads the hash — it just must not leak it. */
  async audit() {
    const all = await super.list();

    return { checked: all.length, computedByHand: 'kept' };
  }
}

const vault = frond('vault', {
  entities: [Secret],
  handlers: [
    crud(SecretHandler, Secret, { operations: { audit: op({ cardinality: 'one' }) } }),
  ],
  operationsOverrides: { 'secret.audit': { kind: 'query' } },
});

/** The real shape: ListResult IS an array, carrying its cursor on itself. */
function listResult(rows: Record<string, unknown>[]) {
  return Object.assign([...rows], {
    total: rows.length,
    hasMore: false,
    endCursor: 'a1',
  });
}

async function boot() {
  const storage = {
    list: vi.fn(async () => listResult([row])),
    findById: vi.fn(async () => row),
    create: vi.fn(async () => row),
    update: vi.fn(async () => row),
    delete: vi.fn(async () => true),
    output: () => storage,
  };
  const app = await createApp({
    fronds: [vault],
    storageFactory: (() => storage) as unknown as StorageFactory,
  });

  return { app, run: createLocalRunner(app) };
}

const empty = { params: {}, query: {}, input: undefined, state: {} };

describe('a write-only field never crosses the façade outbound', () => {
  it('omits it from a list, keeping the cursor the array carries', async () => {
    const { app, run } = await boot();
    const out = (await run({ address: 'secret', op: 'list' }, empty)) as any;

    expect(out.items[0]).toEqual({ id: 'a1', label: 'prod key' });
    expect(JSON.stringify(out)).not.toContain(SECRET);
    // A page states its counts as FIELDS, so projecting the rows leaves them where they are —
    // and `JSON.stringify` keeps them, which an array carrying them as properties did not.
    expect(out.total).toBe(1);
    expect(out.hasMore).toBe(false);
    expect(out.endCursor).toBe('a1');
    await app.dispose();
  });

  it('omits it from a single record', async () => {
    const { app, run } = await boot();
    const out = await run(
      { address: 'secret', op: 'findById' },
      { ...empty, params: { id: 'a1' } },
    );

    expect(out).toEqual({ id: 'a1', label: 'prod key' });
    await app.dispose();
  });

  it('accepts it inbound and omits it from what the write returns', async () => {
    const { app, run } = await boot();
    // write-only is exactly that: a client may SUPPLY it, never read it back.
    const out = await run(
      { address: 'secret', op: 'create' },
      { ...empty, input: { label: 'prod key', passwordHash: SECRET } },
    );

    expect(out).toEqual({ id: 'a1', label: 'prod key' });
    await app.dispose();
  });

  it('leaves keys the schema knows nothing about untouched', async () => {
    const { app, run } = await boot();
    const out = await run({ address: 'secret', op: 'audit' }, empty);

    expect(out).toEqual({ checked: 1, computedByHand: 'kept' });
    await app.dispose();
  });

  it('passes a scalar result through', async () => {
    const { app, run } = await boot();
    const out = await run(
      { address: 'secret', op: 'delete' },
      { ...empty, params: { id: 'a1' } },
    );

    expect(out).toBe(true);
    await app.dispose();
  });
});

describe('the presenter — computed fields, added last', () => {
  // The page, not the row: a computed field answers as many values as it was given,
  // in the same order — which is what lets a field that reads do it once.
  const presenter = {
    excerpt: (rows: { input: string }[]) => rows.map((p) => p.input.slice(0, 5)),
    async authorName(rows: { authorId: string }[]) {
      return rows.map((p) => `author:${p.authorId}`);
    },
  };
  const names = new Map([
    ['excerpt', new OutputView({})],
    ['authorName', new OutputView({})],
  ]);

  it('adds one field per presenter method, on a single row', async () => {
    const out = await new PresenterExecutor(presenter, names).present({
      id: '1',
      input: 'abcdefgh',
      authorId: 'a',
    });
    expect(out).toEqual({
      id: '1',
      input: 'abcdefgh',
      authorId: 'a',
      excerpt: 'abcde',
      authorName: 'author:a',
    });
  });

  it("walks a list — and keeps a ListResult's own properties", async () => {
    const rows = Object.assign([{ id: '1', input: 'abcdefgh', authorId: 'a' }], {
      total: 12,
      hasMore: true,
    });
    const out = (await new PresenterExecutor(presenter, names).present(rows)) as {
      total?: number;
      hasMore?: boolean;
    }[];
    expect(out[0]).toMatchObject({ excerpt: 'abcde', authorName: 'author:a' });
    expect((out as unknown as { total: number }).total).toBe(12);
    expect((out as unknown as { hasMore: boolean }).hasMore).toBe(true);
  });

  it('is a no-op without a presenter, and leaves scalars alone', async () => {
    expect(await new PresenterExecutor(undefined, names).present({ id: '1' })).toEqual({
      id: '1',
    });
    expect(
      await new PresenterExecutor(presenter, new Map()).present({ id: '1' }),
    ).toEqual({ id: '1' });
    expect(await new PresenterExecutor(presenter, names).present(true)).toBe(true);
    expect(await new PresenterExecutor(presenter, names).present(null)).toBeNull();
  });
});
