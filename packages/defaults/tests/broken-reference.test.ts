/** A `ref()` a foreign key holds is refused in the words the guard uses where none does: which field, which row, how many. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage } from '@fougere/adapter-memory';
import { createSqliteSource } from '@fougere/adapter-sql';
import {
  createApp,
  createLocalRunner,
  crud,
  Crud,
  frond,
  Invocation,
  validationErrorsOf,
  type App,
} from '@fougere/core';
import { entity, primary, ref, text } from '@fougere/schema';
import { layerOf, storageFrom } from '../src/storage/resolveStorage.js';

class Customer extends entity({ id: primary(text()), name: text() }) {}
class Order extends entity({ id: primary(text()), customerId: ref(Customer) }) {}
class CustomerHandler extends Crud<Customer> {}
class OrderHandler extends Crud<Order> {}

const fronds = () => [
  frond('shop', {
    entities: [Customer, Order],
    handlers: [crud(CustomerHandler, Customer), crud(OrderHandler, Order)],
  }),
];
let app: App;
afterEach(() => app.dispose());

const booted = {
  'a foreign key': async () => {
    const storage = storageFrom({
      main: { source: createSqliteSource({ path: ':memory:' }) },
    });
    app = await createApp({
      ...layerOf(storage),
      fronds: fronds(),
      extensions: [{ name: 'schema' }],
    });
    await storage.migrate!(app);
  },
  'the guard': async () => {
    app = await createApp({ storageFactory: createMemoryStorage, fronds: fronds() });
  },
};

describe.each(Object.entries(booted))('a reference %s holds', (_held, boot) => {
  const ask = (address: string, op: string, sent: object) =>
    createLocalRunner(app)({ address, op }, Invocation.from(sent)).catch(
      (error: unknown) => error,
    );

  it('names the field and the row that is not there', async () => {
    await boot();
    const refused = await ask('order', 'create', {
      input: { id: 'o1', customerId: 'nope' },
    });

    expect(refused).toMatchObject({
      code: 'VALIDATION_FAILED',
      message:
        'order.create names rows that do not exist: customerId "nope" — no customer holds it',
    });
    expect(validationErrorsOf(refused)).toEqual([
      { path: ['customerId'], message: '"nope" — no customer holds it' },
    ]);
  });

  it('counts the rows that still name the one to go, which stays', async () => {
    await boot();
    await ask('customer', 'create', { input: { id: 'c1', name: 'Ada' } });
    for (const id of ['o1', 'o2'])
      await ask('order', 'create', { input: { id, customerId: 'c1' } });

    expect(await ask('customer', 'delete', { params: { id: 'c1' } })).toMatchObject({
      code: 'CONFLICT',
      message: expect.stringContaining(
        '2 order row(s) still point to this one through customerId',
      ),
    });
    expect(await ask('customer', 'findById', { params: { id: 'c1' } })).toMatchObject({
      name: 'Ada',
    });
  });
});

describe('a table older than the reference its entity declares', () => {
  class Line extends entity({
    id: primary(text()),
    customerId: ref(Customer, { onDelete: 'cascade' }),
  }) {}
  class LineHandler extends Crud<Line> {}

  const onTables = async (lines: string) => {
    const source = createSqliteSource({ path: ':memory:' });
    source.sqlite.exec(
      `create table customers (id text primary key, name text not null); create table lines (id text primary key, customer_id text not null ${lines})`,
    );
    const written: string[] = [];
    const warn = vi.spyOn(console, 'warn').mockImplementation((...words) => {
      written.push(words.join(' '));
    });
    app = await createApp({
      ...layerOf(storageFrom({ main: { source } })),
      fronds: [
        frond('shop', {
          entities: [Customer, Line],
          handlers: [crud(CustomerHandler, Customer), crud(LineHandler, Line)],
        }),
      ],
    });
    warn.mockRestore();

    return written.join('\n');
  };
  const ask = (address: string, op: string, sent: object) =>
    createLocalRunner(app)({ address, op }, Invocation.from(sent)).catch(
      (error: unknown) => error,
    );

  it.each([
    ['keeps no key at all', ''],
    ['refuses a deletion the entity carries down', 'references customers (id)'],
  ])(
    'that %s is stood in for: said at the boot, checked at each write, carried out at each deletion',
    async (_table, lines) => {
      const said = await onTables(lines);
      await ask('customer', 'create', { input: { id: 'c1', name: 'Ada' } });
      await ask('line', 'create', { input: { id: 'l1', customerId: 'c1' } });

      expect(said).toContain('[reference-not-in-database] line.customerId → customer');
      expect(
        await ask('line', 'create', { input: { id: 'l2', customerId: 'nope' } }),
      ).toMatchObject({ code: 'VALIDATION_FAILED' });
      expect(await ask('customer', 'delete', { params: { id: 'c1' } })).toBe(true);
      expect(((await ask('line', 'list', {})) as { items: unknown[] }).items).toEqual([]);
    },
  );

  it('says nothing of one that keeps it as the entity states', async () => {
    expect(await onTables('references customers (id) on delete cascade')).not.toContain(
      'reference-not-in-database',
    );
  });
});
