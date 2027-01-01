/**
 * A query that crosses two sources — the thing the by-key path cannot do.
 *
 * `findByKeys` enriches a page; it never selects one. Filtering, sorting or counting
 * on the other side means reading that side whole, which is the failure this exists to
 * remove. Everything below runs against two real SQLite files.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import Database from 'better-sqlite3';
import { entity, primary, text, number, ref } from '@fougere/schema';
import { connectSources, type Reads } from '../src/index.js';

class Book extends entity({ id: primary(), title: text(), language: text() }) {}
class Loan extends entity({ id: primary(), bookId: ref(Book), reader: text() }) {}

/** The answer's shape — no table, no identity: it describes a result. */
class LoansByLanguage extends entity({
  language: text(),
  loans: number({ integer: true }),
}) {}

let dir: string;
let sources: Reads;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'fougere-duck-'));

  const main = new Database(join(dir, 'main.db'));
  main.exec(`create table loans(id text primary key, book_id text, reader text)`);
  const loan = main.prepare('insert into loans values (?,?,?)');
  main.transaction(() => {
    for (let i = 0; i < 300; i++) loan.run(`l${i}`, `b${i % 40}`, `r${i % 7}`);
  })();
  main.close();

  const archive = new Database(join(dir, 'archive.db'));
  archive.exec(`create table books(id text primary key, title text, language text)`);
  const book = archive.prepare('insert into books values (?,?,?)');
  archive.transaction(() => {
    for (let i = 0; i < 40; i++) book.run(`b${i}`, `titre ${i}`, i % 2 ? 'fr' : 'en');
  })();
  archive.close();

  sources = await connectSources({
    sources: {
      main: { type: 'sqlite', path: join(dir, 'main.db') },
      archive: { type: 'sqlite', path: join(dir, 'archive.db'), rows: ['Book'] },
    },
    reads: [Loan, Book],
  });
});

afterAll(async () => {
  await sources?.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('a query across two sources', () => {
  it('groups by a column of the OTHER source — what by-key cannot do', async () => {
    const rows = await sources.read(LoansByLanguage)`
      select b.language, count(*) as loans
      from ${Loan} l join ${Book} b on b.id = l.book_id
      group by b.language
      order by b.language`;

    expect(rows).toEqual([
      { language: 'en', loans: 150 },
      { language: 'fr', loans: 150 },
    ]);
    // `count(*)` is a BigInt off the driver, and the shape says integer.
    expect(typeof rows[0]!.loans).toBe('number');
  });

  it('filters and sorts on the other side, and pages there', async () => {
    class Item extends entity({ id: primary(), title: text() }) {}
    const rows = await sources.read(Item)`
      select l.id, b.title
      from ${Loan} l join ${Book} b on b.id = l.book_id
      where b.language = 'fr'
      order by b.title desc
      limit 3`;

    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.title.startsWith('titre '))).toBe(true);
  });

  it('attaches only what the scope reads', () => {
    expect([...sources.attached.keys()].sort()).toEqual(['archive', 'main']);
  });
});

describe('what the query may name', () => {
  it('refuses an entity outside `reads` — its table is not in this connection', async () => {
    class Elsewhere extends entity({ id: primary() }) {}
    class Item extends entity({ id: primary() }) {}
    await expect(sources.read(Item)`select id from ${Elsewhere}`).rejects.toThrow(
      /Elsewhere is used in a query but is not in `reads`/,
    );
  });

  it('refuses a plain value — this tag substitutes entities, not parameters', async () => {
    class Item extends entity({ id: primary() }) {}
    await expect(
      sources.read(Item)`select id from ${Loan} where reader = ${'r1'}`,
    ).rejects.toThrow(/Only an entity can go inside/);
  });
});

describe('the declared shape is the fence', () => {
  it('drops a column it does not name — a `select *` never leaks past it', async () => {
    class OnlyId extends entity({ id: primary() }) {}
    const [row] = await sources.read(OnlyId)`select * from ${Loan} limit 1`;

    expect(Object.keys(row!)).toEqual(['id']);
    expect(row).not.toHaveProperty('reader');
  });

  it('refuses when the query and the shape disagree, showing both', async () => {
    class Mismatched extends entity({ id: primary(), titre: text() }) {}
    await expect(
      sources.read(Mismatched)`select l.id, l.reader from ${Loan} l limit 1`,
    ).rejects.toThrow(/expects `titre`, and the query returns `id`, `reader`/);
  });

  it('maps a snake_case column onto the field that declares it', async () => {
    class WithFk extends entity({ id: primary(), bookId: text() }) {}
    const [row] = await sources.read(WithFk)`select id, book_id from ${Loan} limit 1`;
    expect(row!.bookId).toMatch(/^b\d+$/);
  });
});

describe('a source DuckDB cannot attach', () => {
  it('is refused by name, and says what to do instead', async () => {
    await expect(
      connectSources({
        sources: {
          main: { type: 'sqlite', path: ':memory:' },
          legacy: { type: 'mssql', url: 'Server=x;', rows: ['Book'] },
        },
        reads: [Book],
      }),
    ).rejects.toThrow(/which DuckDB cannot read/);
  });

  it('opens a path with an apostrophe, beside a source that holds values alone', async () => {
    const path = join(mkdtempSync(join(tmpdir(), "l'app-")), 'main.db');
    const database = new Database(path);
    database.exec(
      "create table books(id text primary key, title text, language text); insert into books values ('b', 'Pnin', 'en')",
    );
    database.close();
    const reads = await connectSources({
      sources: {
        main: { type: 'sqlite', path },
        config: { type: 'file', path: 'config', values: ['Meili'] },
      },
      reads: [Book],
    });

    expect(await reads.read(Book)`select * from ${Book}`).toEqual([
      { id: 'b', title: 'Pnin', language: 'en' },
    ]);
    await reads.close();
    rmSync(dirname(path), { recursive: true });
  });
});
