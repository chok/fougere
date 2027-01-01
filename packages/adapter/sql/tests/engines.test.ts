/**
 * One declaration on every engine: the tables are created, created again without a refusal, read by
 * page, and an `integer` widened. SQLite always runs; the others when `FOUGERE_TEST_PG`,
 * `FOUGERE_TEST_MYSQL` or `FOUGERE_TEST_MSSQL` names a database the test may empty, with the drivers
 * installed in `FOUGERE_TEST_PG_APP`.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { UnnamedRowError } from '@fougere/core/contract';
import {
  Bundle,
  entity,
  indexed,
  list,
  number,
  primary,
  optional,
  ref,
  text,
  unique,
  type Entity,
  type Fields,
} from '@fougere/schema';
import { createKyselySource, createSqliteSource, type SqlSource } from '../src/index.js';
import { dialects } from '../src/dialect/dialects.js';

const servers = {
  pg: process.env.FOUGERE_TEST_PG,
  mysql: process.env.FOUGERE_TEST_MYSQL,
  mssql: process.env.FOUGERE_TEST_MSSQL,
};
const sources: [string, SqlSource][] = [
  ['sqlite', createSqliteSource({ path: ':memory:' })],
];
for (const name of ['pg', 'mysql', 'mssql'] as const) {
  const url = servers[name];
  if (url)
    sources.push([
      name,
      createKyselySource(dialects[name].open(url, process.env.FOUGERE_TEST_PG_APP), name),
    ]);
}

afterAll(async () => {
  for (const [, source] of sources) await source.close?.();
});

const id = (rank: number) => `0000000${rank}-0000-4000-8000-000000000000`;

class Gauge extends entity(
  {
    id: primary(),
    code: unique(text()),
    rank: indexed(number({ integer: true })),
    size: number({ integer: true, min: 0, default: 3 }),
    label: text({ min: 1, max: 4 }),
  },
  { index: [['label', 'rank']] },
) {}

/** Its lists open on a value, which every engine writes as the JSON it is. */
class Shelf extends entity({
  id: primary(),
  name: text(),
  tags: list(text(), { default: ['new', "l'été"] }),
}) {}

/** Nothing names one of its rows. */
class Visit extends entity({ page: text(), rank: number() }) {}

class Author extends entity({ id: primary(), name: text() }) {}
class Genre extends entity({ slug: primary(text({ max: 40 })) }) {}
class Shop extends entity({ number: primary(number({ integer: true })) }) {}
class Book extends entity({
  id: primary(),
  authorId: ref(Author),
  genre: optional(ref(Genre)),
  shop: optional(ref(Shop, { onDelete: 'cascade' })),
}) {}

const viewOf = (name: string, type: unknown) =>
  ({ entities: new Map([[name, type]]) }) as never;

describe.each(sources)('%s', (name, source) => {
  beforeEach(async () => {
    for (const table of [
      'books',
      'authors',
      'genres',
      'shops',
      'gauges',
      'weights',
      'racks',
      'visits',
    ])
      await sql`drop table if exists ${sql.table(table)}`.execute(source.db);
  });

  it('keeps rows nothing names, and never takes one for all of them', async () => {
    await source.migrate!(viewOf('visit', Visit));
    const visits = source.storageFactory(Visit as never, 'visit');
    await visits.create({ page: '/a', rank: 1 });
    expect(
      await visits.createAll([
        { page: '/a', rank: 2 },
        { page: '/b', rank: 3 },
      ]),
    ).toEqual([
      { page: '/a', rank: 2 },
      { page: '/b', rank: 3 },
    ]);

    for (const gesture of [
      () => visits.findById('x'),
      () => visits.update('x', { page: '/c' }),
      () => visits.update('x', (row) => row),
      () => visits.delete('x'),
      () => visits.findByKeys(['x']),
      () => visits.updateByKeys(['x'], (row) => row),
      () => visits.upsert({ page: '/c' }),
      () => visits.upsertAll([{ page: '/c' }]),
      () => visits.list({ after: 'x', limit: 1 }),
    ])
      await expect(gesture()).rejects.toThrow(UnnamedRowError);

    const page = await visits.list({ limit: 2, count: true });
    expect([page.length, page.total, page.hasMore, page.endCursor]).toEqual([
      2,
      3,
      true,
      undefined,
    ]);
    expect(
      (await visits.list({ orderBy: 'rank' })).map(
        ({ page: read, rank }) => `${read} ${rank}`,
      ),
    ).toEqual(['/a 1', '/a 2', '/b 3']);
    expect(await visits.findAllBy({ page: '/a' })).toHaveLength(2);
  });

  const gauges = async () => {
    await source.migrate!(viewOf('gauge', Gauge));

    return source.storageFactory(Gauge as never, 'gauge');
  };

  it('refuses a key that names no row, and a row still named to go, as a broken reference', async () => {
    const view = {
      entities: new Map<string, unknown>([
        ['author', Author],
        ['genre', Genre],
        ['shop', Shop],
        ['book', Book],
      ]),
    } as never;
    await source.migrate!(view);
    const [authors, books] = [
      source.storageFactory(Author as never, 'author'),
      source.storageFactory(Book as never, 'book'),
    ];
    const broken = {
      name: 'BrokenReferenceError',
      message: expect.stringContaining(
        'names one that does not exist, or is still named by another',
      ),
    };

    expect([...(await source.references!(view))].sort()).toEqual([
      ['book.authorId', 'restrict'],
      ['book.genre', 'restrict'],
      ['book.shop', 'cascade'],
    ]);
    await expect(books.create({ authorId: id(1) })).rejects.toMatchObject(broken);
    await authors.create({ id: id(1), name: 'Ada' });
    const book = (await books.create({ authorId: id(1) })) as { id: string };
    await expect(books.update(book.id, { authorId: id(2) })).rejects.toMatchObject(
      broken,
    );
    await expect(authors.delete(id(1))).rejects.toMatchObject(broken);
    await expect(books.update(book.id, { genre: 'nope' })).rejects.toMatchObject(broken);
    await expect(books.update(book.id, { shop: 7 })).rejects.toMatchObject(broken);
  });

  it('keeps a reference added to a table that was there', async () => {
    class Draft extends entity({ id: primary() }) {}
    class Signed extends entity({
      id: primary(),
      authorId: optional(ref(Author, { onDelete: 'cascade' })),
    }) {}
    await source.migrate!({
      entities: new Map<string, unknown>([
        ['author', Author],
        ['book', Draft],
      ]),
    } as never);
    await source.migrate!({
      entities: new Map<string, unknown>([
        ['author', Author],
        ['book', Signed],
      ]),
    } as never);
    const [authors, books] = [
      source.storageFactory(Author as never, 'author'),
      source.storageFactory(Signed as never, 'book'),
    ];
    await authors.create({ id: id(1), name: 'Ada' });
    const { id: signed } = (await books.create({ authorId: id(1) })) as { id: string };
    await authors.delete(id(1));

    expect(await books.findById(signed)).toBeUndefined();
    expect(
      await source.references!({
        entities: new Map<string, unknown>([
          ['author', Author],
          ['book', Signed],
        ]),
      } as never),
    ).toEqual(new Map([['book.authorId', 'cascade']]));
  });

  it('adds a required column to an empty table, and refuses it where rows are there, naming how many', async () => {
    class Bare extends entity({ id: primary() }) {}
    class Named extends entity({ id: primary(), label: text() }) {}
    class Priced extends entity({ id: primary(), label: text(), price: number() }) {}
    await source.migrate!(viewOf('gauge', Bare));
    await source.migrate!(viewOf('gauge', Named));
    await source
      .storageFactory(Named as never, 'gauge')
      .create({ id: id(1), label: 'a' });

    expect(await source.database.refusals(viewOf('gauge', Priced))).toEqual([
      {
        entity: 'gauges',
        field: 'price',
        reason: expect.stringMatching(
          /^required, and 1 row is already there .*optional\(text\(\)\)\.$/,
        ),
      },
    ]);
    await expect(source.migrate!(viewOf('gauge', Priced))).rejects.toThrow(
      '[column-without-value] gauges.price',
    );
    expect(
      await source.storageFactory(Named as never, 'gauge').findById(id(1)),
    ).toMatchObject({ label: 'a' });
  });

  describe.each([
    ['a new table', false],
    ['a table that holds rows', true],
  ])('on %s', (_case, isThere) => {
    const fields = { id: primary(), code: text(), label: text() };
    class Bare extends entity(fields) {}
    const forms = {
      'a unique field': class extends entity({ ...fields, code: unique(text()) }) {},
      'a unique group of one': class extends entity(fields, { unique: [['code']] }) {},
      'two fields unique together': class extends entity(fields, {
        unique: [['code', 'label']],
      }) {},
    };

    it.each(Object.entries(forms))(
      '%s takes no second row, and is asked once',
      async (_form, Form) => {
        if (isThere) {
          await source.migrate!(viewOf('gauge', Bare));
          await source
            .storageFactory(Bare as never, 'gauge')
            .create({ id: id(1), code: 'z', label: 'z' } as never);
          expect(await source.pending!(viewOf('gauge', Form))).toEqual([
            expect.stringMatching(/^gauges\.code.* — not unique$/),
          ]);
        }
        await source.migrate!(viewOf('gauge', Form));
        const gauges = source.storageFactory(Form as never, 'gauge');
        await gauges.create({ id: id(2), code: 'a', label: 'a' } as never);

        await expect(
          gauges.create({ id: id(3), code: 'a', label: 'a' } as never),
        ).rejects.toMatchObject({ code: 'CONFLICT' });
        expect(await source.pending!(viewOf('gauge', Form))).toEqual([]);
        expect((await source.database.missing(viewOf('gauge', Form))).all).toEqual([]);
      },
    );

    it('fields reached together have one index, asked once and never a reason to stop', async () => {
      const Form = class extends entity(fields, { index: [['label', 'code']] }) {};
      if (isThere) {
        await source.migrate!(viewOf('gauge', Bare));
        expect(await source.pending!(viewOf('gauge', Form))).toEqual([]);
      }
      const created = await source.database.migrate(viewOf('gauge', Form));

      expect(created.filter(({ kind }) => kind === 'createIndex')).toHaveLength(1);
      expect((await source.database.missing(viewOf('gauge', Form))).all).toEqual([]);
    });
  });

  it('recognizes what was made unique under another name', async () => {
    const fields = { id: primary(), code: text({ max: 40 }), label: text({ max: 40 }) };
    await source.migrate!(
      viewOf('gauge', class extends entity(fields, { index: [['code', 'label']] }) {}),
    );
    await sql`alter table ${sql.table('gauges')} add constraint gauges_by_hand unique (${sql.ref('label')}, ${sql.ref('code')})`
      .execute(source.db)
      .catch(() =>
        sql`create unique index gauges_by_hand on ${sql.table('gauges')} (${sql.ref('label')}, ${sql.ref('code')})`.execute(
          source.db,
        ),
      );

    expect(
      (
        await source.database.missing(
          viewOf(
            'gauge',
            class extends entity(fields, { unique: [['code', 'label']] }) {},
          ),
        )
      ).all,
    ).toEqual([]);
  });

  it('cuts no text to fit an index, and says how many are too long', async () => {
    class Loose extends entity({ id: primary(), code: text() }) {}
    class Strict extends entity({ id: primary(), code: unique(text()) }) {}
    await source.migrate!(viewOf('gauge', Loose));
    const gauges = source.storageFactory(Loose as never, 'gauge');
    await gauges.create({ id: id(1), code: 'x'.repeat(300) } as never);
    const bounds = name === 'mysql' || name === 'mssql';

    expect(await source.database.refusals(viewOf('gauge', Strict))).toEqual(
      bounds
        ? [
            {
              entity: 'gauges',
              field: 'code',
              reason: expect.stringContaining(
                '255 characters at most here, and 1 row holds a longer one',
              ),
            },
          ]
        : [],
    );
    if (bounds)
      await expect(source.migrate!(viewOf('gauge', Strict))).rejects.toThrow(
        '[column-type-kept] gauges.code',
      );
    expect(await gauges.findById(id(1))).toMatchObject({ code: 'x'.repeat(300) });
  });

  it('makes a field unique under live rows, and refuses it naming the value two of them share', async () => {
    class Loose extends entity({ id: primary(), code: text() }) {}
    class Strict extends entity({ id: primary(), code: unique(text()) }) {}
    await source.migrate!(viewOf('gauge', Loose));
    const gauges = source.storageFactory(Loose as never, 'gauge');
    await gauges.createAll([
      { id: id(1), code: 'a' },
      { id: id(2), code: 'a' },
    ] as never);

    expect(await source.database.refusals(viewOf('gauge', Strict))).toEqual([
      {
        entity: 'gauges',
        field: 'code',
        reason: expect.stringContaining("2 rows hold 'a'"),
      },
    ]);
    await expect(source.migrate!(viewOf('gauge', Strict))).rejects.toThrow(
      '[unique-value-shared] gauges.code',
    );

    await gauges.update(id(2), { code: 'b' } as never);
    await source.migrate!(viewOf('gauge', Strict));
    await expect(gauges.create({ id: id(3), code: 'b' } as never)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('creates each index once, and migrating again changes nothing', async () => {
    const changes = await source.database.migrate(viewOf('gauge', Gauge));

    expect(
      changes
        .flatMap((change) => (change.kind === 'createIndex' ? [change.index.name] : []))
        .sort(),
    ).toEqual(['gauges_code_unique', 'gauges_label_rank_idx', 'gauges_rank_idx']);
    await expect(source.migrate!(viewOf('gauge', Gauge))).resolves.toBeUndefined();
  });

  it('creates a table whose list has a default, and gives it to a row that states none', async () => {
    await source.migrate!(viewOf('rack', Shelf));
    const shelves = source.storageFactory(Shelf as never, 'rack');
    const { id: key } = (await shelves.create({ name: 'top' })) as { id: string };

    expect(await shelves.findById(key)).toMatchObject({ tags: ['new', "l'été"] });
  });

  it('refuses a second row under one unique value', async () => {
    const rows = await gauges();
    await rows.create({ code: 'a', rank: 1, label: 'x' });

    await expect(rows.create({ code: 'a', rank: 2, label: 'x' })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('creates every row or none, however many statements it takes', async () => {
    const rows = await gauges();
    const page = Array.from({ length: 13_000 }, (_, at) => ({
      code: `c${at}`,
      rank: at,
      label: 'x',
    }));

    await expect(
      rows.createAll([...page, { code: 'c0', rank: 0, label: 'x' }]),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    expect((await rows.list({ limit: 1, count: true })).total).toBe(0);
  }, 30_000);

  it('counts a text in characters', async () => {
    const rows = await gauges();

    await expect(
      rows.create({ code: 'a', rank: 1, label: 'éééé' }),
    ).resolves.toMatchObject({ label: 'éééé' });
  });

  it.each([
    [{ limit: 2 }, [1, 2]],
    [{ limit: 2, after: id(2) }, [3, 4]],
    [{ limit: 2, page: 2, orderBy: 'rank' }, [3, 4]],
    [{ limit: 2, orderBy: 'rank', order: 'desc' as const }, [5, 4]],
    [{ offset: 3, orderBy: 'rank' }, [4, 5]],
    [{ limit: 2, where: { rank: { gte: 3 } }, orderBy: 'rank' }, [3, 4]],
  ])('reads a page: %j', async (options, ranks) => {
    const rows = await gauges();
    for (const rank of [3, 1, 5, 2, 4])
      await rows.create({ id: id(rank), code: `c${rank}`, rank, label: 'x' });

    expect((await rows.list(options)).map((row) => row.rank)).toEqual(ranks);
    expect(await rows.findBy({ code: 'c4' })).toMatchObject({ rank: 4 });
  });

  const weights = (fields: Fields) =>
    Object.defineProperty(class extends entity(fields) {}, 'name', {
      value: 'Weight',
    }) as unknown as Entity;
  const widen = async (
    before: Fields,
    after: Fields,
    renamed: Record<string, string> = {},
  ) => {
    const [was, is] = [
      weights({ id: primary(), ...before }),
      weights({ id: primary(), ...after }),
    ];
    await source.migrate!(viewOf('weight', was));
    await source.storageFactory(was as never, 'weight').create({ value: 2 });
    const step = Bundle.fromSchemas({ weight: was }).diff(
      Bundle.fromSchemas({ weight: is }),
      { renamed: { weight: renamed } },
    );
    const plan = async () =>
      source.database.plan(
        step,
        viewOf('weight', is),
        await source.database.readSchema(),
      );
    const first = await plan();
    if (first.refusals.length > 0) return { refusals: first.refusals };
    await source.database.apply(first);
    const rows = source.storageFactory(is as never, 'weight');
    const field = Object.keys(after)[0]!;
    await rows.create({ [field]: 1.5 });

    return {
      values: (await rows.list()).map((row) => row[field]).sort(),
      left: (await plan()).changes,
    };
  };

  it('widens an integer, its rows kept, and asks for nothing the second time', async () => {
    expect(
      await widen({ value: number({ integer: true }) }, { value: number() }),
    ).toEqual({ values: [1.5, 2], left: [] });
  });

  it('widens a field renamed in the same step', async () => {
    expect(
      await widen(
        { value: number({ integer: true }) },
        { mass: number() },
        { value: 'mass' },
      ),
    ).toEqual({ values: [1.5, 2], left: [] });
  });

  it('keeps the default and the CHECK, or refuses where the engine cannot', async () => {
    const widened = await widen(
      { value: number({ integer: true, min: 0, default: 3 }) },
      { value: number({ min: 0, default: 3 }) },
    );

    expect(widened).toEqual(
      name === 'mssql'
        ? {
            refusals: [
              {
                entity: 'weight',
                field: 'value',
                reason: expect.stringContaining('SQL Server'),
              },
            ],
          }
        : { values: [1.5, 2], left: [] },
    );
  });
});
