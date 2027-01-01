/** The boot knows no subject by name: it starts on none of them, and refuses what a frond asks for and nobody keeps. */
import { entity, primary, ref, text } from '@fougere/schema';
import { describe, expect, it } from 'vitest';
import { AppBoot } from '../src/boot/AppBoot.js';
import type { CreateAppOptions } from '../src/boot/CreateAppOptions.js';
import { Module, type EntityRows } from '../src/boot/Module.js';
import {
  Collect,
  createLocalRunner,
  Event,
  frond,
  Invocation,
  Present,
  Repository,
  type Storage,
} from '../src/index.js';
import { standard } from '../src/module/standard.js';
import { StorageWrite } from '../src/storage/StorageWrite.js';
import { sharedMemory } from './memory.js';

class Note extends entity({ id: primary(), body: text() }) {}
class Reply extends entity({ id: primary(), noteId: ref(Note) }) {}

class NoteHandler {
  constructor(private notes: Repository<Note>) {}

  async write(body: string): Promise<Note> {
    return this.notes.create({ body });
  }
}
const written = {
  ctor: NoteHandler,
  deps: ['Repository<Note>'],
  operations: { write: { params: { body: 'string' }, output: Note } },
};

class Counter extends Present<Note> {}
class Finder extends Collect<Note> {
  async collect(): Promise<Note | undefined> {
    return undefined;
  }
}
class Listening {
  async hear(): Promise<void> {}
}

const asking = {
  relation: { fronds: [frond('blog', { entities: [Note, Reply] })] },
  transaction: {
    fronds: [
      frond('blog', {
        entities: [Note],
        providers: [{ ctor: Listening, deps: ['Transaction<[Note]>'] }],
      } as never),
    ],
  },
  collector: {
    fronds: [
      frond('blog', {
        entities: [Note],
        collectors: [{ ctor: Finder, extends: [Collect, Note] }],
      } as never),
    ],
  },
  presenter: {
    fronds: [
      frond('blog', {
        entities: [Note],
        presenters: [{ ctor: Counter, extends: [Present, Note] }],
      } as never),
    ],
  },
  value: {
    fronds: [frond('blog', { entities: [Note] })],
    values: { sourceOf: () => 'env' } as never,
  },
  event: {
    fronds: [
      frond('blog', {
        entities: [Note],
        handlers: [
          { ctor: Listening, operations: { hear: { params: { note: Event(Note) } } } },
        ],
      } as never),
    ],
  },
  state: { fronds: [frond('blog', {})], state: { cart: {} } as never },
} satisfies Record<string, CreateAppOptions>;

describe('a boot on no module', () => {
  it('starts an app that asks for none, and answers its calls', async () => {
    const app = await new AppBoot(
      {
        fronds: [frond('blog', { entities: [Note], handlers: [written] } as never)],
        storageFactory: sharedMemory(),
      },
      [],
    ).run();

    expect(
      await createLocalRunner(app)(
        { address: 'note', op: 'write' },
        { ...Invocation.empty, query: { body: 'hello' } },
      ),
    ).toMatchObject({ body: 'hello' });
    await app.dispose();
  });

  it.each(Object.entries(asking))(
    'refuses what asks for %s, saying who asks',
    async (need, options) => {
      const without = standard.filter((type) => type.keeps !== need);

      await expect(new AppBoot(options, without).run()).rejects.toMatchObject({
        reasons: [{ code: 'need-unkept', subject: need }],
      });
    },
  );
});

describe('a module nobody told the boot of', () => {
  it('stands in front of the rows, and is released with the app', async () => {
    const seen: string[] = [];
    class Journal extends Module {
      override rows({ name }: EntityRows, inner: Storage): Storage {
        return StorageWrite.around(inner, (write) => {
          seen.push(`${name}.${write.gesture}`);

          return write.land();
        });
      }

      override release(): void {
        seen.push('released');
      }
    }
    const app = await new AppBoot(
      {
        fronds: [frond('blog', { entities: [Note], handlers: [written] } as never)],
        storageFactory: sharedMemory(),
      },
      [Journal],
    ).run();
    await app.storageFor('note')!.create({ body: 'x' });
    await app.dispose();

    expect(seen).toEqual(['note.create', 'released']);
  });
});
