/**
 * No write goes around a guard: every gesture `Storage` carries is either a read listed here or a
 * write judged for its shape, its references, and the `Transaction` running around it.
 */
import { describe, expect, it } from 'vitest';
import { entity, primary, ref, text } from '@fougere/schema';
import { StorageGuard } from '../src/dispatch/StorageGuard.js';
import { FrameGuard } from '../src/module/frame/FrameGuard.js';
import { RelationGuard } from '../src/module/relation/RelationGuard.js';
import { binding } from '../src/slots.js';
import { Storage } from '../src/storage/Storage.js';

class Author extends entity({ id: primary() }) {}
class Post extends entity({ id: primary(), title: text(), author: ref(Author) }) {}

type Row = Record<string, unknown>;
type Gestures = Record<string, (...args: unknown[]) => Promise<unknown>>;

const READS = [
  'list',
  'findById',
  'findBy',
  'findAllBy',
  'findByKeys',
  'findAllByKeys',
  'output',
  'client',
];
const gestures = Object.getOwnPropertyNames(Storage.prototype).filter(
  (name) => name !== 'constructor' && !READS.includes(name),
);

/** What each gesture is called with, to write this row. */
const CALLS: Record<string, (row: Row) => unknown[][]> = {
  create: (row) => [[row]],
  createAll: (row) => [[[row]]],
  upsert: (row) => [[row]],
  upsertAll: (row) => [[[row]]],
  update: (row) => [
    ['p1', row],
    ['p1', () => row],
  ],
  updateByKeys: (row) => [[['p1'], () => row]],
  delete: () => [['p1']],
};

/** Rows that land whatever reaches them, a computed change included. */
function rows() {
  const landed: unknown[] = [];
  const land = async (...args: unknown[]) => {
    const last = args.at(-1);
    landed.push(
      typeof last === 'function' ? await (last as (row: Row) => unknown)({}) : last,
    );

    return {};
  };

  return {
    landed,
    storage: Object.fromEntries(gestures.map((name) => [name, land])) as Gestures,
  };
}

const valid = { id: 'p1', title: 'x', author: 'ada' };
const guards = {
  shape: (storage: Gestures) => new StorageGuard(Post.getFields(), 'post').guard(storage),
  reference: (storage: Gestures) =>
    new RelationGuard('post', [
      {
        field: 'author',
        target: 'author',
        missing: async (keys: readonly unknown[]) => keys.filter((key) => key !== 'ada'),
      } as never,
    ]).guard(storage),
  transaction: (storage: Gestures) => new FrameGuard('post').guard(storage),
};

describe('every write of a storage', () => {
  it('is known to this test', () => {
    expect(gestures.toSorted()).toEqual(Object.keys(CALLS).toSorted());
  });

  it.each(gestures)(
    '%s lands through each guard when nothing is wrong',
    async (gesture) => {
      for (const guard of Object.values(guards)) {
        for (const args of CALLS[gesture]!(valid)) {
          const { landed, storage } = rows();
          await guard(storage)[gesture]!(...args);
          expect(landed).toHaveLength(1);
        }
      }
    },
  );

  it.each(gestures.filter((name) => name !== 'delete'))(
    '%s is judged for its shape and its references',
    async (gesture) => {
      for (const args of CALLS[gesture]!({ ...valid, title: 3 })) {
        const { landed, storage } = rows();
        await expect(
          (async () => guards.shape(storage)[gesture]!(...args))(),
        ).rejects.toThrow(
          new RegExp(`post\\.${gesture} was given an invalid row.*title`),
        );
        expect(landed).toEqual([]);
      }
      for (const args of CALLS[gesture]!({ ...valid, author: 'nobody' })) {
        const { landed, storage } = rows();
        await expect(
          (async () => guards.reference(storage)[gesture]!(...args))(),
        ).rejects.toThrow(
          `post.${gesture} names rows that do not exist: author "nobody"`,
        );
        expect(landed).toEqual([]);
      }
    },
  );

  it.each(gestures)(
    '%s is refused inside a transaction it does not go through',
    async (gesture) => {
      const { landed, storage } = rows();
      const inside = binding.within(
        {
          rowsOf: () => undefined,
          transaction: { key: 'Transaction<[Other]>', lists: new Set(['other']) },
        },
        async () => {
          for (const args of CALLS[gesture]!(valid)) {
            await expect(
              (async () => guards.transaction(storage)[gesture]!(...args))(),
            ).rejects.toThrow(`post.${gesture}() does not go through`);
          }
        },
      );
      await inside;
      expect(landed).toEqual([]);
    },
  );
});
