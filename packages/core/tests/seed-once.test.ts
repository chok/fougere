import { describe, it, expect } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import {
  crud,
  Crud,
  createApp,
  frond,
  Seeds,
  storageOver,
  type Store,
  type Values,
} from '../src/index.js';

class Note extends entity({ id: primary(), title: text() }) {}
class NoteHandler extends Crud<Note> {}

const mapStore = (): Store => {
  const map = new Map<string, Values>();

  return {
    client: map,
    get: async (key) => map.get(key),
    has: async (key) => map.has(key),
    set: async (key, values) => {
      map.set(key, values);
    },
    delete: async (key) => map.delete(key),
    all: async () => [...map.values()],
  };
};

describe('a seed', () => {
  it('plants once, and a second boot reads the rows it finds as rows', async () => {
    // `list` answers a page, not an array. Read as an array, `.length` was undefined, the
    // emptiness check never held, and every boot planted the same rows again.
    await using app = await createApp({
      fronds: [frond('notes', { entities: [Note], handlers: [crud(NoteHandler, Note)] })],
      storageFactory: storageOver(() => mapStore()),
    });
    const seeds = [
      { entityName: 'note', data: [{ title: 'first' }], filePath: 'Note.seed.ts' },
    ];
    const said: string[] = [];

    await new Seeds(seeds).plant(app, (line) => said.push(line));
    await new Seeds(seeds).plant(app, (line) => said.push(line));

    expect((await app.storageFor('note')!.list()).length).toBe(1);
    expect(said.join('\n')).toMatch(/note: skipped \(1 exist\)/);
  });

  it.each([
    ['ids of its own', { generate: 'uuidv7' as const }],
    ['cuid2 ids', { generate: 'cuid2' as const }],
  ])(
    'is planted once by two processes that both found nothing, with %s',
    async (_, key) => {
      class Leaf extends entity({ id: primary(key), title: text() }) {}
      const rows = mapStore();
      const seeds = [
        {
          entityName: 'leaf',
          data: [{ title: 'first' }, { title: 'second' }],
          filePath: 'Leaf.seed.ts',
        },
      ];
      let waiting = 0;
      let open = () => {};
      const bothRead = new Promise<void>((resolve) => {
        open = resolve;
      });
      /** Holds each process after its first read, so both have seen an empty table. */
      const reading: Store = {
        ...rows,
        all: async () => {
          const read = await rows.all();
          if (read.length === 0 && ++waiting === 2) open();
          if (read.length === 0) await bothRead;

          return read;
        },
      };
      const boot = () =>
        createApp({
          fronds: [frond('notes', { entities: [Leaf] })],
          storageFactory: storageOver(() => reading),
        });
      await using one = await boot();
      await using other = await boot();

      await Promise.all([one, other].map((app) => new Seeds(seeds).plant(app)));

      expect((await one.storageFor('leaf')!.list()).map((row) => row.title)).toEqual([
        'first',
        'second',
      ]);
    },
  );

  it('still refuses rows that contradict each other', async () => {
    await using app = await createApp({
      fronds: [frond('notes', { entities: [Note] })],
      storageFactory: storageOver(() => mapStore()),
    });
    const seeds = [
      {
        entityName: 'note',
        data: [
          { id: 'a', title: 'x' },
          { id: 'a', title: 'y' },
        ],
        filePath: 'Note.seed.ts',
      },
    ];

    await expect(new Seeds(seeds).plant(app)).rejects.toThrow(/Seed 'note' failed/);
  });
});
