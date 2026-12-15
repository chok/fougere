/** One question to the rows answers alike wherever they are kept, case in `contains` apart. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContainer } from '@fougere/container';
import { createApp, frond, migrating, type App } from '@fougere/core';
import { date, entity, number, optional, primary, text } from '@fougere/schema';
import { createMemorySource } from '@fougere/adapter-memory';
import { createSqliteSource } from '@fougere/adapter-sql';
import { layerOf, storageFrom } from '../src/storage/ResolvedStorage.js';

class Item extends entity({ id: primary(text()), name: optional(text()), size: optional(number()), at: optional(date()) }) {}

const first = new Date('2026-01-01T00:00:00Z');
const rows = [
  { id: '1', name: 'Abc', size: 1, at: first },
  { id: '2', name: 'a%c', size: null, at: null },
  { id: '3', name: null, size: 3, at: null },
  { id: '4', name: 'abc', size: 10, at: new Date('2026-02-01T00:00:00Z') },
  { id: '5', name: 'zed', size: 2, at: null },
];

const where: [string, Record<string, unknown>, string[]][] = [
  ['contains a %, as a character', { name: { contains: '%' } }, ['2']],
  ['contains a _, as a character', { name: { contains: 'a_c' } }, []],
  ['contains nothing, on a value only', { name: { contains: '' } }, ['1', '2', '4', '5']],
  ['is not, an empty value kept', { name: { ne: 'Abc' } }, ['2', '3', '4', '5']],
  ['is not empty', { name: { ne: null } }, ['1', '2', '4', '5']],
  ['is none of, an empty value kept', { name: { notIn: ['Abc'] } }, ['2', '3', '4', '5']],
  ['is empty', { name: null }, ['3']],
  ['is one of, empty among them', { name: [null, 'zed'] }, ['3', '5']],
  ['is a date', { at: first }, ['1']],
  ['is between two dates', { at: { gte: first, lte: first } }, ['1']],
];

const ids = (found: { id: string }[]) => found.map((row) => row.id).sort();

describe.each([['memory', createMemorySource], ['sqlite', () => createSqliteSource({ path: ':memory:' })]] as const)('%s', (_kind, source) => {
  let app: App;
  const items = () => app.storageFor<Item & { id: string }>('item')!;

  beforeAll(async () => {
    const storage = storageFrom({ main: { source: source() } });
    app = await createApp({ createContainer, ...layerOf(storage), extensions: [migrating(storage.migrate)], fronds: [frond('shop', { entities: [Item] })] });
    for (const row of rows) await items().create(row as never);
  });
  afterAll(() => app.dispose());

  it.each(where)('answers %s', async (_what, criteria, expected) => {
    expect(ids(await items().list({ where: criteria }))).toEqual(expected);
  });

  it('pages after a key', async () => {
    expect(ids(await items().list({ after: '2', limit: 2 }))).toEqual(['3', '4']);
    const none = await items().list({ limit: 0 });
    expect([none.length, none.hasMore]).toEqual([0, true]);
  });

  it('reads every row once when its cursor is followed, whatever order they were written in', async () => {
    const late = { id: '0', name: 'late', size: 0, at: null };
    await items().create(late as never);
    const seen: string[] = [];
    let page = await items().list({ limit: 2 });
    while (page.length > 0) {
      seen.push(...page.map((row) => row.id));
      page = await items().list({ limit: 2, after: page.endCursor });
    }
    await items().delete('0');

    expect(seen).toEqual(['0', '1', '2', '3', '4', '5']);
  });

  it('hands no cursor over a sorted page, since `after` would refuse it', async () => {
    const sorted = await items().list({ orderBy: 'size', limit: 2 });

    expect([sorted.hasMore, sorted.endCursor]).toEqual([true, undefined]);
  });

  it('refuses what it could not answer alike', async () => {
    await expect(items().list({ after: '2', orderBy: 'size' })).rejects.toThrow(/`after` pages by the key/);
    await expect(items().list({ order: 'zut' as never })).rejects.toThrow(/`order` is "zut"/);
  });
});
