import {
  Boundaries,
  created,
  date,
  entity,
  many,
  number,
  optional,
  primary,
  readOnly,
  text,
} from '@fougere/schema';
import { describe, expect, it, vi } from 'vitest';
import { StorageGuard } from '../src/dispatch/StorageGuard.js';
import { storageOver, type Store } from '../src/storage/Store.js';
import type { Values } from '../src/storage/Values.js';

describe('StorageGuard', () => {
  const fields = { name: text(), stock: number({ min: 0 }) };

  it('forwards valid writes without changing the storage interface', async () => {
    const storage = {
      marker: 'storage',
      create: vi.fn(async (input: object) => input),
      update: vi.fn(async (_id: string, input: object) => input),
      list: vi.fn(async () => []),
    };
    const guarded = new StorageGuard(fields, 'product').guard(storage);

    await expect(guarded.create({ name: 'Fern', stock: 2 })).resolves.toEqual({
      name: 'Fern',
      stock: 2,
    });
    expect(guarded.marker).toBe('storage');
  });

  it('rejects invalid domain output on the promise boundary', async () => {
    const create = vi.fn(async (input: object) => input);
    const guarded = new StorageGuard(fields, 'product').guard({
      create,
      update: vi.fn(async (_id: string, input: object) => input),
    });

    await expect(guarded.create({ name: 'Fern', stock: -1 })).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
      message: expect.stringContaining('product.create'),
    });
    expect(create).not.toHaveBeenCalled();
  });

  describe.each([
    ['create', (guarded: any, row: object) => guarded.create(row), 'whole'],
    ['createAll', (guarded: any, row: object) => guarded.createAll([row]), 'whole'],
    ['upsert', (guarded: any, row: object) => guarded.upsert(row), 'whole'],
    ['upsertAll', (guarded: any, row: object) => guarded.upsertAll([row]), 'whole'],
    ['update', (guarded: any, row: object) => guarded.update('n1', row), 'change'],
    [
      'updateByKeys',
      (guarded: any, row: object) => guarded.updateByKeys(['n1'], () => row),
      'change',
    ],
  ] as const)('%s', (_name, write, states) => {
    const declared = {
      id: primary(),
      title: text({ min: 1 }),
      ownerId: readOnly(text()),
      tags: many(() => class Tag extends entity({ id: primary() }) {}),
    };
    const written: unknown[] = [];
    const guarded = new StorageGuard(declared, 'note').guard({
      create: async (row: object) => void written.push(row),
      createAll: async (rows: object[]) => void written.push(...rows),
      upsert: async (row: object) => void written.push(row),
      upsertAll: async (rows: object[]) => void written.push(...rows),
      update: async (_id: string, row: object) => void written.push(row),
      updateByKeys: async (_ids: string[], change: () => Promise<object>) =>
        void written.push(await change()),
    });
    const whole = { title: 'Fern', ownerId: 'u1' };

    it("writes a readOnly field, which is the server's to fill", async () => {
      written.length = 0;
      await write(guarded, whole);
      expect(written).toEqual([whole]);
    });

    it.each([
      ['an unknown field', { ...whole, nope: 1 }, /nope: Unknown field/],
      ['an invalid value', { ...whole, title: '' }, /title: /],
      ['a null the field does not admit', { ...whole, ownerId: null }, /ownerId: /],
      ['a collection', { ...whole, tags: [] }, /tags: Read-only/],
    ])('refuses %s', async (_, row, refusal) => {
      written.length = 0;
      await expect(write(guarded, row)).rejects.toThrow(refusal);
      expect(written).toEqual([]);
    });

    it(
      states === 'whole'
        ? 'refuses a row missing a required field'
        : 'takes what changes, and an undefined is no change',
      async () => {
        written.length = 0;
        const partial = write(guarded, { title: 'Moss', ownerId: undefined });
        if (states === 'whole')
          await expect(partial).rejects.toThrow(/ownerId: Required/);
        else await partial;
        expect(written).toEqual(states === 'whole' ? [] : [{ title: 'Moss' }]);
      },
    );
  });

  it('refuses a creation missing a field nothing fills, and lets through what something does', async () => {
    const declared = {
      id: primary(),
      ownerId: readOnly(text()),
      rank: readOnly(number({ default: 0 })),
      note: optional(text()),
      at: created(),
    };
    const create = vi.fn(async (input: object) => input);
    const createAll = vi.fn(async (inputs: readonly object[]) => inputs);
    const guarded = new StorageGuard(declared, 'note').guard({
      create,
      createAll,
      update: vi.fn(async (_id: string, input: object) => input),
    });

    await expect(guarded.create({})).rejects.toThrow(
      /note\.create was given an invalid row: ownerId: Required$/,
    );
    await expect(guarded.createAll([{ ownerId: 'u1' }, {}])).rejects.toThrow(
      /row 1 of this page — ownerId: Required$/,
    );
    await expect(guarded.create({ ownerId: 'u1' })).resolves.toEqual({ ownerId: 'u1' });
    await expect(guarded.update('n1', {})).resolves.toEqual({});
    expect(createAll).not.toHaveBeenCalled();
  });

  it('rejects unknown list options instead of widening the query', async () => {
    const list = vi.fn(async (_options?: object) => []);
    const guarded = new StorageGuard(fields, 'product').guard({
      create: vi.fn(),
      update: vi.fn(),
      list,
    });

    await expect(guarded.list({ categoryId: 'c1' })).rejects.toThrow(
      /unknown option `categoryId`/,
    );
    expect(list).not.toHaveBeenCalled();
  });

  it('covers upsert, which writes the same rows through another name', async () => {
    const upsert = vi.fn(async (input: object) => input);
    const guarded = new StorageGuard(fields, 'product').guard({
      create: vi.fn(),
      update: vi.fn(),
      upsert,
    });

    await expect(guarded.upsert({ name: 'Fern', stock: -1 })).rejects.toMatchObject({
      message: expect.stringContaining('.upsert'),
    });
    expect(upsert).not.toHaveBeenCalled();
  });

  it('validates a whole page before the first row of it is written', async () => {
    const upsertAll = vi.fn(async (rows: readonly object[]) => rows.length);
    const guarded = new StorageGuard(fields, 'product').guard({
      create: vi.fn(),
      update: vi.fn(),
      upsertAll,
    });

    await expect(
      guarded.upsertAll([
        { name: 'Fern', stock: 1 },
        { name: 'Moss', stock: -1 },
      ]),
    ).rejects.toThrow(/row 1 of this page — stock/);
    expect(upsertAll).not.toHaveBeenCalled();
  });

  it('hands the storage the value it PARSED, the way the client facade does', async () => {
    const create = vi.fn(async (input: object) => input);
    const guarded = new StorageGuard({ ...fields, at: date() }, 'product').guard({
      create,
      update: vi.fn(),
    });

    await guarded.create({ name: 'Fern', stock: 1, at: '2026-09-05T00:00:00.000Z' });

    expect(create.mock.calls[0]![0]).toEqual({
      name: 'Fern',
      stock: 1,
      at: new Date('2026-09-05T00:00:00.000Z'),
    });
  });

  it('converts nothing the code wrote: it holds the value already, and only a date may be a text', async () => {
    let decoded = 0;
    Boundaries.decoders.register('guardCents', (value) => {
      decoded += 1;

      return { value: Number(value) / 100 };
    });
    const rows = new Map<string, Values>();
    const store: Store = {
      get: async (key) => rows.get(key),
      has: async (key) => rows.has(key),
      set: async (key, values) => {
        rows.set(key, values);
      },
      delete: async (key) => rows.delete(key),
      all: async () => [...rows.values()],
      client: rows,
    };
    const priced = {
      id: primary(),
      amount: number().with({ boundary: { in: { decode: 'guardCents' } } }),
    };
    const storage = storageOver(() => store)(
      { getFields: () => priced, getUnique: () => [] } as never,
      'money',
    );
    const guarded = new StorageGuard(priced, 'money').guard(storage);

    await guarded.upsertAll([{ id: 'a', amount: 100 }]);

    expect(decoded).toBe(0);
    expect(rows.get('a')?.amount).toBe(100);
  });
});
