/** An engine that opens no transaction, as D1 is: a row is changed from what it is all the same. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import BetterSqlite from 'better-sqlite3';
import { SqliteDialect, type Driver } from 'kysely';
import { entity, json, number, optional, primary, text } from '@fougere/schema';
import { createKyselySource, type SqlSource } from '../src/source/SqlSource.js';

class Stock extends entity({
  id: primary(text()),
  left: number({ integer: true }),
  note: optional(text()),
  tags: json<string[]>(),
}) {}

class WithoutTransaction extends SqliteDialect {
  override createDriver(): Driver {
    const driver = super.createDriver();
    driver.beginTransaction = () =>
      Promise.reject(new Error('Transactions are not supported yet.'));

    return driver;
  }
}

let source: SqlSource;
beforeAll(async () => {
  source = createKyselySource(
    new WithoutTransaction({ database: new BetterSqlite(':memory:') }),
    'sqlite',
    { transacts: false },
  );
  await source.migrate({ entities: new Map([['stock', Stock]]) });
});
afterAll(() => source.close());

describe('a row changed from what it is', () => {
  it('loses no change made at the same time', async () => {
    const stocks = source.storageFactory(Stock as never, 'stock');
    await stocks.create({ id: 'pen', left: 10, tags: ['a'] } as never);
    await Promise.all(
      Array.from({ length: 8 }, () =>
        stocks.update('pen', async (row) => {
          await new Promise((resolve) => setTimeout(resolve, 1));

          return { left: (row.left as number) - 1 };
        }),
      ),
    );

    expect(await stocks.findById('pen')).toMatchObject({
      left: 2,
      note: null,
      tags: ['a'],
    });
  });

  it('writes nothing when nothing changes, and refuses a row that is not there', async () => {
    const stocks = source.storageFactory(Stock as never, 'stock');

    expect(await stocks.update('pen', () => ({}))).toMatchObject({ left: 2 });
    await expect(stocks.update('none', () => ({ left: 1 }))).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
