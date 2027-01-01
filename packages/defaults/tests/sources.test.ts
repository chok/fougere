/**
 * An entity's rows live where the app says, and the DDL stops pretending otherwise.
 *
 * Until now one source held everything: `Tables` gathered every frond into ONE batch,
 * so a `ref()` always found its target and always got a foreign key. Cut per source,
 * a miss finally means something — and it means two different things, which is why
 * `elsewhere` exists.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { entity, primary, ref, text } from '@fougere/schema';
import {
  Tables,
  createKyselySource,
  createSqliteSource,
  type Database as SqlDatabase,
} from '@fougere/adapter-sql';
import { SqliteDialect } from 'kysely';
import Database from 'better-sqlite3';
import { SourceTables } from '@fougere/core';
import { resolveStorage, storageFrom } from '../src/storage/resolveStorage.js';

class Reader extends entity({ id: primary(), name: text() }) {}
class Book extends entity({ id: primary(), title: text() }) {}
class Loan extends entity({ id: primary(), readerId: ref(Reader), bookId: ref(Book) }) {}

const app = {
  fronds: [
    { name: 'people', entities: [{ name: 'reader', entityClass: Reader }] },
    { name: 'catalog', entities: [{ name: 'book', entityClass: Book }] },
    { name: 'lending', entities: [{ name: 'loan', entityClass: Loan }] },
  ],
};

const fkOf = (tables: readonly any[], table: string, column: string) =>
  tables.find((t) => t.name === table)?.columns.find((c: any) => c.name === column)
    ?.references;

describe('the DDL of one source', () => {
  it('constrains what it hosts and leaves the rest a bare column', () => {
    // `catalog` lives elsewhere: the column stays, the foreign key goes. Two databases
    // share no constraint — that is physics, not a limit of the framework.
    const tables = Tables.fromView(
      {
        ...new SourceTables(app.fronds.filter((f) => f.name !== 'catalog')).view(),
        inOtherSources: ['book'],
      },
      (name) => `${name}s`,
    ).all;

    expect(fkOf(tables, 'loans', 'reader_id')).toMatchObject({
      table: 'readers',
      column: 'id',
    });
    expect(fkOf(tables, 'loans', 'book_id')).toBeUndefined();
    // The column itself is never dropped: the relation survives, only the pretence goes.
    expect(tables.find((t) => t.name === 'loans')!.columns.map((c) => c.name)).toContain(
      'book_id',
    );
  });

  it('refuses a target no source hosts, rather than reading it as a boundary', () => {
    // The dangerous case: a bad registration looks EXACTLY like a cross-source target.
    // Silence would turn a typo into a silently dropped constraint.
    expect(
      () =>
        Tables.fromView(
          {
            ...new SourceTables(app.fronds.filter((f) => f.name !== 'catalog')).view(),
            inOtherSources: [],
          },
          (name) => `${name}s`,
        ).all,
    ).toThrow(/ref\(Book\)\n +No source holds Book/);
  });

  it('keeps every constraint when nothing is declared elsewhere', () => {
    // One database, no `sources:` — the behaviour an existing app must keep.
    const tables = Tables.fromView(
      new SourceTables(app.fronds).view(),
      (name) => `${name}s`,
    ).all;
    expect(fkOf(tables, 'loans', 'book_id')).toMatchObject({
      table: 'books',
      column: 'id',
    });
    expect(fkOf(tables, 'loans', 'reader_id')).toMatchObject({
      table: 'readers',
      column: 'id',
    });
  });
});

describe('resolveStorage with a second source', () => {
  it('hands each entity the engine its source names', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fougere-sources-'));
    try {
      const storage = resolveStorage({
        main: { type: 'sqlite', path: join(dir, 'main.db') },
        archive: { type: 'sqlite', path: join(dir, 'archive.db'), rows: ['Book'] },
      });
      await storage.migrate!(app as never);

      const readerStorage = storage.storageFactory!(Reader, 'reader');
      const bookStorage = storage.storageFactory!(Book, 'book');
      await readerStorage.create({ name: 'ada' });
      await bookStorage.create({ title: 'the book' });

      // Each engine holds its own table and only its own — the proof the two are
      // really two, and not one handle handed out twice.
      const inMain = (t: string) =>
        (readerStorage.client() as any)
          .selectFrom('sqlite_master')
          .select('name')
          .where('name', '=', t)
          .executeTakeFirst();
      const inArchive = (t: string) =>
        (bookStorage.client() as any)
          .selectFrom('sqlite_master')
          .select('name')
          .where('name', '=', t)
          .executeTakeFirst();

      expect(await inMain('readers')).toBeDefined();
      expect(await inMain('books')).toBeUndefined();
      expect(await inArchive('books')).toBeDefined();
      expect(await inArchive('readers')).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses an entity two sources claim, naming both', () => {
    expect(() =>
      resolveStorage({
        main: { type: 'sqlite', path: ':memory:' },
        archive: { type: 'sqlite', path: ':memory:', rows: ['Book'] },
        cold: { type: 'sqlite', path: ':memory:', rows: ['Book'] },
      }),
    ).toThrow(/is listed in both 'archive' and 'cold'/);
  });

  it('lets the format of the type refuse what its entry does not hold', () => {
    // The format lives in `adapter/sql`, the only one that knows what a pg entry needs.
    expect(() =>
      resolveStorage({
        main: { type: 'sqlite', path: ':memory:' },
        legacy: { type: 'pg', rows: ['Book'] } as never,
      }),
    ).toThrow(/sources\.legacy.*url/s);
  });

  it('refuses a type nothing answers, listing what does', () => {
    expect(() =>
      resolveStorage({
        main: { type: 'sqlite', path: ':memory:' },
        archive: { type: 'redis', rows: ['Book'] } as never,
      }),
    ).toThrow(/sources\.archive\.type\n +Unknown source type 'redis'.*sqlite/s);
  });

  it('opens one file when one source is declared', () => {
    const storage = resolveStorage({ main: { type: 'sqlite', path: ':memory:' } });
    expect(storage.storageFactory).toBeDefined();
    expect(storage.transacted).toBeDefined();
  });
});

describe('storageFrom — an engine the caller built', () => {
  it('places an entity on a hand-built Kysely dialect, and migrates it there', async () => {
    // What a config cannot state: a driver whose connection is not a url. Here the
    // caller brings the engine — this one happens to be sqlite so the test can read it
    // back, but nothing in the routing knows or asks.
    const archive = createKyselySource(
      new SqliteDialect({ database: new Database(':memory:') }),
      'sqlite',
    );
    const storage = storageFrom({
      main: { source: createSqliteSource({ path: ':memory:' }) },
      archive: { source: archive, rows: ['Book'] },
    });

    await storage.migrate!(app as never);
    const bookStorage = storage.storageFactory!(Book, 'book');
    await bookStorage.create({ title: 'brought my own engine' });

    const held = async (client: any, table: string) =>
      client
        .selectFrom('sqlite_master')
        .select('name')
        .where('name', '=', table)
        .executeTakeFirst();

    expect(await held(archive.db, 'books')).toBeDefined();
    expect(await held(archive.db, 'readers')).toBeUndefined();
    expect(
      await held((storage.databaseOf!('main') as SqlDatabase).db, 'readers'),
    ).toBeDefined();
    expect(
      await held((storage.databaseOf!('main') as SqlDatabase).db, 'books'),
    ).toBeUndefined();
  });

  it('answers for the source the work runs in, not for the default one', () => {
    // A frame whose members all live in `archive` gets `archive`'s transaction. Reading
    // the default one instead compensated it — silently, and only in a deployment that had split.
    const nothing = { storageFactory: (() => ({})) as never, name: 'nothing' };
    const split = storageFrom({
      main: { source: nothing },
      archive: { source: createSqliteSource({ path: ':memory:' }), rows: ['Book'] },
    });

    expect(split.transacts!('archive')).toBe(true);
    expect(split.transacts!('main')).toBe(false);

    const other = storageFrom({
      main: { source: createSqliteSource({ path: ':memory:' }) },
      cold: { source: nothing, rows: ['Book'] },
    });

    expect(other.transacts!('main')).toBe(true);
    expect(other.transacts!('cold')).toBe(false);
  });

  it('answers what it keeps at the rows, which an entity declaring unique cannot know', () => {
    // The judge travels with the declaration and refuses the duplicate it can SEE. The second
    // of two writes arriving together is the source's to refuse, and a source that keeps
    // nothing says nothing — the same silence as one that hands out no transaction.
    const nothing = { storageFactory: (() => ({})) as never, name: 'nothing' };
    const split = storageFrom({
      main: { source: nothing },
      archive: { source: createSqliteSource({ path: ':memory:' }), rows: ['Book'] },
    });

    expect(split.enforces!('archive', 'unique')).toBe(true);
    expect(split.enforces!('main', 'unique')).toBe(false);
  });

  it('never takes a source nothing is written to for the one holding the rest', () => {
    // `env` lists no rows either, and only its being read-only tells it from `main`.
    const nothing = { storageFactory: (() => ({})) as never, name: 'nothing' };
    const storage = storageFrom({
      main: { source: createSqliteSource({ path: ':memory:' }), values: ['Catalog'] },
      env: { source: nothing, values: ['Meili'], readOnly: true },
    });

    expect(storage.sourceOf!('book')).toBe('main');
  });

  it('refuses two writable sources listing no rows, naming both', () => {
    expect(() =>
      storageFrom({
        main: { source: createSqliteSource({ path: ':memory:' }) },
        cold: { source: createSqliteSource({ path: ':memory:' }) },
      }),
    ).toThrow(/'main' and 'cold' list no rows/);
  });

  it('holds no rest when every source lists its rows', () => {
    const storage = storageFrom({
      archive: { source: createSqliteSource({ path: ':memory:' }), rows: ['Book'] },
    });

    expect(storage.sourceOf!('book')).toBe('archive');
    expect(storage.sourceOf!('reader')).toBeUndefined();
  });

  it('keeps rows in memory when no source holds any', () => {
    const nothing = { storageFactory: (() => ({})) as never, name: 'nothing' };
    const storage = storageFrom({
      env: { source: nothing, values: ['Meili'], readOnly: true },
    });

    expect(storage.sourceOf!('book')).toBe('memory');
  });

  it('refuses an entity held as rows in one source and as a value in another', () => {
    expect(() =>
      storageFrom({
        main: { source: createSqliteSource({ path: ':memory:' }), values: ['Book'] },
        archive: { source: createSqliteSource({ path: ':memory:' }), rows: ['Book'] },
      }),
    ).toThrow(/'Book' is listed in the rows: of 'archive' and the values: of 'main'/);
  });

  it('refuses the same double claim, whoever built the engines', () => {
    const twice = () =>
      storageFrom({
        main: { source: createSqliteSource({ path: ':memory:' }) },
        archive: { source: createSqliteSource({ path: ':memory:' }), rows: ['Book'] },
        cold: { source: createSqliteSource({ path: ':memory:' }), rows: ['Book'] },
      });
    expect(twice).toThrow(/is listed in both 'archive' and 'cold'/);
  });
});

/**
 * The identity map misses on an entity that IS in the batch.
 *
 * A sibling entity importing `./Reader.js` and the scan loading `Reader.ts` are two
 * module instances, so `ref(Reader)` yields a class object the map was never keyed on.
 * Measured on a real app, where the refusal fired on an entity right there in the
 * batch — which is why the three answers are decided on the NAME.
 */
describe('the same entity reached as two class objects', () => {
  it('is still recognised as hosted here, and keeps its constraint', () => {
    // A second declaration of the same entity: same name, different object — exactly
    // what two module instances produce.
    class ReaderTwin extends entity({ id: primary(), name: text() }) {}
    Object.defineProperty(ReaderTwin, 'name', { value: 'Reader' });
    class Visit extends entity({ id: primary(), readerId: ref(ReaderTwin) }) {}

    const tables = Tables.fromView(
      {
        ...new SourceTables([
          { entities: [{ name: 'reader', entityClass: Reader }] },
          { entities: [{ name: 'visit', entityClass: Visit }] },
        ]).view(),
        inOtherSources: [],
      },
      (name) => `${name}s`,
    ).all;

    expect(fkOf(tables, 'visits', 'reader_id')).toMatchObject({
      table: 'readers',
      column: 'id',
    });
  });
});

/**
 * A derivation describes an ANSWER, not a place rows live.
 *
 * Measured on a real app: `Book.pick('id','title')` dropped under `entities/` created
 * a table of its own — and in the DEFAULT database, while `Book` itself lived in
 * another source. A projection of archived rows quietly grew a duplicate elsewhere.
 *
 * Recognised by the inheritance chain and not by where the file sits: a class extending
 * `entity({…})` carries no origin, everything derived from it carries one — an inherited
 * static, so it survives two derivations and still names the ROOT. The whole verdict
 * lives with its owner, in `adapter/sql`'s `anchor.test.ts`; what is checked here is that
 * a source's own partitioning does not reopen it.
 */
describe('a derivation', () => {
  // A CLASS, never `const Card = Book.pick(…)`: a derivation held in a const answers
  // `Schema` to `.name`, and the name is what registers it, names its table and titles
  // it on the card. Extending is what gives the shape an identity.
  class BookCard extends Book.pick('title') {}
  const withCard = {
    fronds: [
      ...app.fronds,
      { name: 'views', entities: [{ name: 'bookCard', entityClass: BookCard }] },
    ],
  };
  const named = (tables: readonly any[]) => tables.map((t) => t.name).sort();

  it('makes no table — it is a shape, not a source', () => {
    expect(
      named(
        Tables.fromView(new SourceTables(withCard.fronds).view(), (n) => `${n}s`).all,
      ),
    ).not.toContain('bookCards');
  });

  it('makes one when the ENTITY anchors — never when a source names it', () => {
    class Archive extends Book.pick('title').anchor() {}
    const withArchive = {
      fronds: [
        ...app.fronds,
        { name: 'views', entities: [{ name: 'archive', entityClass: Archive }] },
      ],
    };

    expect(
      named(
        Tables.fromView(new SourceTables(withArchive.fronds).view(), (n) => `${n}s`).all,
      ),
    ).toContain('archives');
  });

  it('is recognised through the chain, not the file — a class extending one is one too', () => {
    class Deeper extends BookCard.pick('title') {}
    const deep = {
      fronds: [{ name: 'views', entities: [{ name: 'deeper', entityClass: Deeper }] }],
    };
    expect(
      Tables.fromView(new SourceTables(deep.fronds).view(), (n) => `${n}s`).all,
    ).toHaveLength(0);
  });

  it('leaves an entity alone — it inherits from entity() directly and carries no origin', () => {
    expect(
      named(Tables.fromView(new SourceTables(app.fronds).view(), (n) => `${n}s`).all),
    ).toEqual(['books', 'loans', 'readers']);
  });
});
