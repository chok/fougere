/**
 * One declaration on every engine: the tables are created, created again without a refusal, read by
 * page, and an `integer` widened. SQLite always runs; the others when `FOUGERE_TEST_PG`,
 * `FOUGERE_TEST_MYSQL` or `FOUGERE_TEST_MSSQL` names a database the test may empty, with the drivers
 * installed in `FOUGERE_TEST_PG_APP`.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { Bundle, entity, indexed, list, number, primary, text, unique, type Entity, type Fields } from '@fougere/schema';
import { createKyselySource, createSqliteSource, type SqlSource } from '../src/index.js';
import { dialects } from '../src/dialect/dialects.js';

const servers = { pg: process.env.FOUGERE_TEST_PG, mysql: process.env.FOUGERE_TEST_MYSQL, mssql: process.env.FOUGERE_TEST_MSSQL };
const sources: [string, SqlSource][] = [['sqlite', createSqliteSource({ path: ':memory:' })]];
for (const name of ['pg', 'mysql', 'mssql'] as const) {
  const url = servers[name];
  if (url) sources.push([name, createKyselySource(dialects[name].open(url, process.env.FOUGERE_TEST_PG_APP), name)]);
}

afterAll(async () => {
  for (const [, source] of sources) await source.close?.();
});

const id = (rank: number) => `0000000${rank}-0000-4000-8000-000000000000`;

class Gauge extends entity({
  id: primary(),
  code: unique(text()),
  rank: indexed(number({ integer: true })),
  size: number({ integer: true, min: 0, default: 3 }),
  label: text({ min: 1, max: 4 }),
}, { index: [['label', 'rank']] }) {}

/** Its lists open on a value, which every engine writes as the JSON it is. */
class Shelf extends entity({
  id: primary(),
  name: text(),
  tags: list(text(), { default: ['new', "l'été"] }),
}) {}

const viewOf = (name: string, type: unknown) => ({ entities: new Map([[name, type]]) }) as never;

describe.each(sources)('%s', (name, source) => {
  beforeEach(async () => {
    for (const table of ['gauges', 'weights', 'shelves', 'shelfs']) await sql`drop table if exists ${sql.table(table)}`.execute(source.db);
  });

  const gauges = async () => {
    await source.migrate!(viewOf('gauge', Gauge));

    return source.storageFactory(Gauge as never, 'gauge');
  };

  it('creates each index once, and migrating again changes nothing', async () => {
    const changes = await source.database.migrate(viewOf('gauge', Gauge));

    expect(changes.flatMap((change) => (change.kind === 'createIndex' ? [change.index.name] : [])).sort())
      .toEqual(['gauges_code_idx', 'gauges_label_rank_idx', 'gauges_rank_idx']);
    await expect(source.migrate!(viewOf('gauge', Gauge))).resolves.toBeUndefined();
  });

  it('creates a table whose list has a default, and gives it to a row that states none', async () => {
    await source.migrate!(viewOf('shelf', Shelf));
    const shelves = source.storageFactory(Shelf as never, 'shelf');
    const { id: key } = await shelves.create({ name: 'top' }) as { id: string };

    expect(await shelves.findById(key)).toMatchObject({ tags: ['new', "l'été"] });
  });

  it('refuses a second row under one unique value', async () => {
    const rows = await gauges();
    await rows.create({ code: 'a', rank: 1, label: 'x' });

    await expect(rows.create({ code: 'a', rank: 2, label: 'x' })).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('creates every row or none, however many statements it takes', async () => {
    const rows = await gauges();
    const page = Array.from({ length: 13_000 }, (_, at) => ({ code: `c${at}`, rank: at, label: 'x' }));

    await expect(rows.createAll([...page, { code: 'c0', rank: 0, label: 'x' }])).rejects.toMatchObject({ code: 'CONFLICT' });
    expect((await rows.list({ limit: 1, count: true })).total).toBe(0);
  }, 30_000);

  it('counts a text in characters', async () => {
    const rows = await gauges();

    await expect(rows.create({ code: 'a', rank: 1, label: 'éééé' })).resolves.toMatchObject({ label: 'éééé' });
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
    for (const rank of [3, 1, 5, 2, 4]) await rows.create({ id: id(rank), code: `c${rank}`, rank, label: 'x' });

    expect((await rows.list(options)).map((row) => row.rank)).toEqual(ranks);
    expect(await rows.findBy({ code: 'c4' })).toMatchObject({ rank: 4 });
  });

  const weights = (fields: Fields) => Object.defineProperty(class extends entity(fields) {}, 'name', { value: 'Weight' }) as unknown as Entity;
  const widen = async (before: Fields, after: Fields, renamed: Record<string, string> = {}) => {
    const [was, is] = [weights({ id: primary(), ...before }), weights({ id: primary(), ...after })];
    await source.migrate!(viewOf('weight', was));
    await source.storageFactory(was as never, 'weight').create({ value: 2 });
    const step = Bundle.fromSchemas({ weight: was }).diff(Bundle.fromSchemas({ weight: is }), { renamed: { weight: renamed } });
    const plan = async () => source.database.plan(step, viewOf('weight', is), await source.database.readSchema());
    const first = await plan();
    if (first.refusals.length > 0) return { refusals: first.refusals };
    await source.database.apply(first);
    const rows = source.storageFactory(is as never, 'weight');
    const field = Object.keys(after)[0]!;
    await rows.create({ [field]: 1.5 });

    return { values: (await rows.list()).map((row) => row[field]).sort(), left: (await plan()).changes };
  };

  it('widens an integer, its rows kept, and asks for nothing the second time', async () => {
    expect(await widen({ value: number({ integer: true }) }, { value: number() })).toEqual({ values: [1.5, 2], left: [] });
  });

  it('widens a field renamed in the same step', async () => {
    expect(await widen({ value: number({ integer: true }) }, { mass: number() }, { value: 'mass' })).toEqual({ values: [1.5, 2], left: [] });
  });

  it('keeps the default and the CHECK, or refuses where the engine cannot', async () => {
    const widened = await widen({ value: number({ integer: true, min: 0, default: 3 }) }, { value: number({ min: 0, default: 3 }) });

    expect(widened).toEqual(name === 'mssql'
      ? { refusals: [{ entity: 'weight', field: 'value', reason: expect.stringContaining('SQL Server') }] }
      : { values: [1.5, 2], left: [] });
  });
});
