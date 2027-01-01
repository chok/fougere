import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  Card,
  RowLifecycle,
  Visibility,
  created,
  date,
  entity,
  immutable,
  json,
  list,
  many,
  number,
  optional,
  primary,
  readOnly,
  text,
  updated,
  type Create,
  type Insert,
  type Update,
} from '../src/index.js';

class Note extends entity({ id: primary(), body: text() }) {}
class Line extends entity({
  id: primary(),
  label: text(),
  count: number({ default: 1 }),
  day: date({ default: new Date(0) }),
  at: created(),
  seen: updated(),
  cost: readOnly(optional(number())),
  code: immutable(optional(text())),
  notes: many(() => Note),
}) {}
class Order extends entity({
  id: primary(),
  first: json(Line),
  former: optional(json(Line)),
  lines: list(json(Line)),
}) {}
class Parcel extends entity({ order: json(Order) }) {}

const fill = (schema: typeof Order | typeof Parcel, row: Record<string, unknown>) =>
  new RowLifecycle(schema.getFields()).create(row) as Record<string, any>;
const past = '2001-01-01T00:00:00.000Z';

describe('an entity in a field, as a caller sends it', () => {
  it.each(['at', 'seen', 'cost', 'notes'])(
    'refuses what the server writes, as the entity does: %s',
    (name) => {
      const line = { label: 'a', [name]: name === 'notes' ? [] : past };
      const refusedAt = (schema: { validate(input: unknown): any }, input: unknown) =>
        schema
          .validate(input)
          .errors.map(({ path, message }: any) => [path.join('.'), message]);

      expect(refusedAt(Line, line)).toEqual([[name, 'Read-only']]);
      expect(refusedAt(Order, { first: line, lines: [] })).toEqual([
        [`first.${name}`, 'Read-only'],
      ]);
      expect(refusedAt(Order, { first: { label: 'a' }, lines: [line] })).toEqual([
        [`lines.0.${name}`, 'Read-only'],
      ]);
    },
  );

  it('says the same once read from a card', () => {
    const received = Card.fromDescriptor(
      JSON.parse(JSON.stringify(Card.fromSchema(Order).descriptor)),
    ).toSchema();
    expect(
      received.validate({ first: { label: 'a', at: past }, lines: [] }).success,
    ).toBe(false);
    const row = new RowLifecycle(received.getFields()).create({
      first: { label: 'a' },
      lines: [],
    }) as Record<string, any>;
    expect(row.first).toMatchObject({ label: 'a', count: 1, at: expect.any(Date) });
  });
});

describe('a row that was read, sent back', () => {
  it('goes without what the server writes, and is accepted', () => {
    const row = fill(Order, {
      first: { label: 'a', cost: 3, notes: [] },
      lines: [{ label: 'b' }],
    });
    const { id: _id, ...sent } = new Visibility(Order.getFields()).toSend(row) as Record<
      string,
      any
    >;

    expect(Object.keys(sent.lines[0]).sort()).toEqual(['count', 'day', 'id', 'label']);
    expect(Object.keys(sent.first)).not.toContain('cost');
    expect(Order.partial().validate(sent).success).toBe(true);
  });
});

describe('an entity in a field, as it is stored', () => {
  it('is filled like a row: its id, its dates, its defaults', () => {
    const { first, former, lines } = fill(Order, {
      first: { label: 'a' },
      former: null,
      lines: [{ label: 'b', count: 3 }, { label: 'c' }],
    });

    expect(first).toEqual({
      label: 'a',
      id: expect.any(String),
      count: 1,
      day: new Date(0),
      at: expect.any(Date),
      seen: expect.any(Date),
    });
    expect(former).toBeNull();
    expect(lines.map(({ count }: any) => count)).toEqual([3, 1]);
    expect(new Set([first.id, lines[0].id, lines[1].id]).size).toBe(3);
  });

  it('is filled too when it is the default of its field', () => {
    class Tag extends entity({
      id: primary(),
      label: text(),
      count: number({ default: 1 }),
      at: created(),
    }) {}
    class Page extends entity({
      id: primary(),
      tag: json(Tag, { default: { label: 'new' } as never }),
      tags: list(json(Tag), { default: [{ label: 'a' }] as never }),
    }) {}
    const { tag, tags } = new RowLifecycle(Page.getFields()).create({}) as Record<
      string,
      any
    >;

    expect(tag).toEqual({
      label: 'new',
      id: expect.any(String),
      count: 1,
      at: expect.any(Date),
    });
    expect(tags).toEqual([
      { label: 'a', id: expect.any(String), count: 1, at: expect.any(Date) },
    ]);
  });

  it('holds at any depth, and at one instant', () => {
    const { order } = fill(Parcel, {
      order: { first: { label: 'a' }, lines: [{ label: 'b' }] },
    });
    expect(order.id).toEqual(expect.any(String));
    expect(order.lines[0].at).toEqual(order.first.at);
  });

  it('keeps what is there, and the object itself when nothing is missing', () => {
    const full = {
      id: '1',
      label: 'a',
      count: 2,
      day: new Date(1),
      at: new Date(2),
      seen: new Date(3),
    };
    expect(fill(Order, { first: full, lines: [] }).first).toBe(full);
  });

  it('is filled when a change replaces it', () => {
    const { first } = new RowLifecycle(Order.getFields()).update({
      first: { label: 'z' },
    }) as Record<string, any>;
    expect(first).toMatchObject({ label: 'z', count: 1, at: expect.any(Date) });
    expect(new RowLifecycle(Order.getFields()).update({})).toEqual({});
  });
});

describe('an entity in a field, as it is typed', () => {
  type Sent = {
    label: string;
    id?: string;
    count?: number;
    day?: Date;
    code?: string | null;
  };

  it('asks a caller for what a caller writes, the id being there to send a line back', () => {
    expectTypeOf<Create<Order>['first']>().toEqualTypeOf<Sent>();
    expectTypeOf<Create<Order>['lines']>().toEqualTypeOf<Sent[]>();
    expectTypeOf<Create<Order>['former']>().toEqualTypeOf<Sent | null | undefined>();
    expectTypeOf<{ label: string }>().toExtend<NonNullable<Update<Order>['first']>>();
    expectTypeOf<{ id: string; count: number }>().toExtend<
      NonNullable<Update<Order>['first']>
    >();
    expectTypeOf<{ lines: ({ id: string } | { label: string })[] }>().toExtend<
      Update<Order>
    >();
    // @ts-expect-error a line sent in part says which one it is
    const _part: Update<Order> = { lines: [{ count: 1 }] };
    void _part;
    // @ts-expect-error a code is written once
    const _code: Update<Order> = { lines: [{ id: 'a', code: 'b', count: 1 }] };
    void _code;
    expectTypeOf<Create<Parcel>['order']['lines']>().toEqualTypeOf<Sent[]>();
    // @ts-expect-error `at` is written by the server
    const _sent: Create<Order> = { first: { label: 'a', at: new Date() }, lines: [] };
    void _sent;
  });

  it('lets the server write every field, and leave out what is filled', () => {
    expectTypeOf<{
      first: { label: string; at: Date; cost: number };
      lines: never[];
    }>().toExtend<Insert<Order>>();
  });
});
