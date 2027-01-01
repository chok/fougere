import { describe, expect, it } from 'vitest';
import {
  Boundaries,
  Field,
  Visibility,
  created,
  date,
  entity,
  immutable,
  json,
  list,
  lowerFirst,
  number,
  optional,
  primary,
  readOnly,
  text,
  updated,
  writeOnly,
  type SchemaView,
} from '@fougere/schema';
import {
  Crud,
  Invocation,
  createApp,
  createLocalRunner,
  crud,
  frond,
  validationErrorsOf,
} from '@fougere/core';
import { createMemoryStorage } from '@fougere/adapter-memory';
import { createSqliteSource } from '@fougere/adapter-sql';

Boundaries.decoders.register('placeFromCents', (value) =>
  (value as number) < 0
    ? { message: 'Expected cents' }
    : { value: (value as number) / 100 },
);
Boundaries.encoders.register('placeToCents', (value) =>
  Math.round((value as number) * 100),
);
const euros = () =>
  new Field<number>({
    shape: { type: 'number', minimum: 0 },
    boundary: { in: { decode: 'placeFromCents' }, out: { encode: 'placeToCents' } },
  });

const others = () => ({
  label: text({ min: 1 }),
  note: optional(text()),
  price: euros(),
  day: date(),
  count: number({ default: 1 }),
  secret: writeOnly(text()),
  stock: readOnly(optional(number())),
  seat: immutable(text()),
  at: created(),
  seen: updated(),
});
class Ticket extends entity({ id: primary(), ...others() }) {}
class Named extends entity({ id: primary(text()), ...others() }) {}
class Board extends entity({
  id: primary(),
  name: text(),
  tickets: list(json(Ticket)),
}) {}
class NamedBoard extends entity({
  id: primary(),
  name: text(),
  tickets: list(json(Named)),
}) {}
class Frame extends entity({ id: primary(), name: text(), ticket: json(Ticket) }) {}
class NamedFrame extends entity({ id: primary(), name: text(), ticket: json(Named) }) {}

type Row = Record<string, any>;
interface Place {
  entity: SchemaView;
  key?: Row;
  holding(ticket: Row): Row;
  held(row: Row): Row;
}
const itself = { holding: (ticket: Row) => ticket, held: (row: Row) => row };
const listed = {
  holding: (ticket: Row) => ({ name: 'b', tickets: [ticket] }),
  held: (row: Row) => row.tickets[0],
};
const alone = {
  holding: (ticket: Row) => ({ name: 'f', ticket }),
  held: (row: Row) => row.ticket,
};
const key = { id: 'A' };
const places: Record<string, Place> = {
  'its own rows': { entity: Ticket, ...itself },
  'its own rows, under a key written by hand': { entity: Named, key, ...itself },
  'a list of another': { entity: Board, ...listed },
  'a list of another, under a key written by hand': {
    entity: NamedBoard,
    key,
    ...listed,
  },
  'a field of another': { entity: Frame, ...alone },
  'a field of another, under a key written by hand': {
    entity: NamedFrame,
    key,
    ...alone,
  },
};

type Factory = (schema: SchemaView, name: string) => any;
const storages: Record<string, () => Promise<Factory>> = {
  memory: async () => createMemoryStorage as unknown as Factory,
  sqlite: async () => {
    const source = createSqliteSource({ path: ':memory:' });
    await source.migrate({
      entities: new Map<string, SchemaView>(
        [Ticket, Named, Board, NamedBoard, Frame, NamedFrame].map((one) => [
          lowerFirst(one.name),
          one,
        ]),
      ),
    } as never);

    return source.storageFactory as unknown as Factory;
  },
};

const journey = async (place: Place, storage: string): Promise<Row> => {
  const factory = await storages[storage]!();
  const name = lowerFirst(place.entity.name);
  const kept = new Map<string, any>();
  const storageFactory = (schema: SchemaView, address: string) =>
    kept.get(address) ?? kept.set(address, factory(schema, address)).get(address);
  class PlaceHandler extends Crud<never> {}
  await using app = await createApp({
    storageFactory,
    migrates: true,
    fronds: [
      frond('box', {
        entities: [place.entity],
        handlers: [crud(PlaceHandler, place.entity as never)],
      }),
    ],
  } as never);
  const run = createLocalRunner(app);
  const call = async (op: string, parts: Row): Promise<any> => {
    try {
      return await run({ address: 'place', op }, {
        ...Invocation.empty,
        ...parts,
      } as never);
    } catch (refusal) {
      const errors = validationErrorsOf(refusal);
      if (!errors) throw refusal;

      return { refused: errors.map(({ path, message }) => `${path.at(-1)}: ${message}`) };
    }
  };
  const isItself = place.held === itself.held;
  const day = '2026-03-03T00:00:00.000Z';
  const sent = { ...place.key, label: 'a', price: 1099, day, secret: 's', seat: '12' };
  const said = (row: Row) => (row.refused ? row : place.held(row));
  const stored = async () => place.held(await kept.get(name).findById(id));

  const create = (ticket: Row) =>
    call('create', { input: place.holding(ticket) }).then(said);
  const refusals = {
    at: await create({ ...sent, at: day }),
    label: await create({ ...sent, label: undefined }),
    price: await create({ ...sent, price: -1 }),
    extra: await create({ ...sent, nope: 1 }),
  };

  const row = await call('create', { input: place.holding(sent) });
  const { id } = row;
  const first = place.held(row);
  const change = (ticket: Row) =>
    call('update', {
      params: { id },
      input: isItself ? ticket : place.holding({ id: first.id, ...ticket }),
    }).then(said);
  const known = (ticket: Row) => ({
    ...ticket,
    id: ticket.id === first.id,
    at: ticket.at === first.at,
    seen: typeof ticket.seen,
  });

  const before = await stored();
  await kept
    .get(name)
    .update(id, isItself ? { stock: 5 } : place.holding({ ...before, stock: 5 }));
  const renamed = known(await change({ label: 'b' }));
  const priced = known(await change({ price: 250 }));
  const read = known(said(await call('findById', { params: { id } })));
  const {
    seat: _seat,
    id: _id,
    ...form
  } = new Visibility(Ticket.getFields()).toSend(
    place.held(await call('findById', { params: { id } })),
  );
  const resent = known(await change(form));
  const after = await stored();

  return {
    refusals,
    renamed,
    priced,
    read,
    resent,
    created: {
      ...first,
      id: typeof first.id,
      at: typeof first.at,
      seen: typeof first.seen,
    },
    immutable: await change({ seat: '13' }),
    wrong: await change({ price: 'x' }),
    empty: await change({ label: '' }),
    kept: {
      price: after.price,
      secret: after.secret,
      seat: after.seat,
      stock: after.stock,
      day: new Date(after.day).toISOString(),
    },
  };
};

const expected = {
  refusals: {
    at: { refused: ['at: Read-only'] },
    label: { refused: ['label: Required'] },
    price: { refused: [expect.stringContaining('price: ')] },
    extra: { refused: ['nope: Unknown field'] },
  },
  created: {
    id: 'string',
    label: 'a',
    price: 1099,
    day: '2026-03-03T00:00:00.000Z',
    count: 1,
    seat: '12',
    at: 'string',
    seen: 'string',
  },
  renamed: {
    id: true,
    label: 'b',
    price: 1099,
    day: '2026-03-03T00:00:00.000Z',
    count: 1,
    stock: 5,
    seat: '12',
    at: true,
    seen: 'string',
  },
  priced: {
    id: true,
    label: 'b',
    price: 250,
    day: '2026-03-03T00:00:00.000Z',
    count: 1,
    stock: 5,
    seat: '12',
    at: true,
    seen: 'string',
  },
  immutable: { refused: ['seat: Immutable'] },
  wrong: { refused: [expect.stringContaining('price: ')] },
  empty: { refused: [expect.stringContaining('label: ')] },
  kept: {
    price: 2.5,
    secret: 's',
    seat: '12',
    stock: 5,
    day: '2026-03-03T00:00:00.000Z',
  },
};

describe.each(Object.keys(storages))('an entity kept in %s', (storage) => {
  it.each(Object.keys(places))('obeys the same rules in %s', async (place) => {
    const answered = await journey(places[place]!, storage);
    const withoutNulls = JSON.parse(
      JSON.stringify(answered, (_key, value) => (value === null ? undefined : value)),
    );

    expect(withoutNulls).toEqual({
      ...expected,
      read: expected.priced,
      resent: expected.priced,
    });
  });
});

describe.each(Object.keys(storages))(
  'a list filtered on a value that is converted, in %s',
  (storage) => {
    it('is asked in the words of the caller, and compared with what the row holds', async () => {
      const factory = await storages[storage]!();
      class TicketHandler extends Crud<Ticket> {}
      await using app = await createApp({
        storageFactory: factory,
        migrates: true,
        fronds: [
          frond('box', { entities: [Ticket], handlers: [crud(TicketHandler, Ticket)] }),
        ],
      } as never);
      const run = createLocalRunner(app);
      const call = (op: string, parts: Row) =>
        run({ address: 'ticket', op }, {
          ...Invocation.empty,
          ...parts,
        } as never) as Promise<any>;
      for (const price of [250, 1099])
        await call('create', {
          input: {
            label: 'a',
            price,
            day: '2026-03-03T00:00:00.000Z',
            secret: 's',
            seat: '1',
          },
        });
      const prices = async (query: Row) =>
        (await call('list', { query })).items.map((ticket: Row) => ticket.price);

      expect(await prices({ price: '1099' })).toEqual([1099]);
      await expect(call('list', { query: { price: '-1' } })).rejects.toThrow(
        'price: Expected cents',
      );
      expect(await prices({ where: { price: { gte: 300 } } })).toEqual([1099]);
      expect(await prices({ where: { price: [250, 1099] } })).toHaveLength(2);
      expect(
        (
          await app.storageFor('ticket')!.list({ where: { price: { lt: 3 } } } as never)
        ).map((ticket: Row) => ticket.price),
      ).toEqual([2.5]);
    });
  },
);
