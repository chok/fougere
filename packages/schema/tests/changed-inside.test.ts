import { describe, expect, it } from 'vitest';
import {
  EmbeddedShape,
  InputValidator,
  RowLifecycle,
  created,
  date,
  entity,
  immutable,
  json,
  list,
  number,
  optional,
  primary,
  readOnly,
  text,
  updated,
  writeOnly,
} from '../src/index.js';

class Line extends entity({
  id: primary(),
  label: text(),
  note: optional(text()),
  added: created(),
  touched: updated(),
  cost: readOnly(optional(number())),
}) {}
class Address extends entity({
  city: text(),
  floor: optional(text()),
  since: created(),
}) {}
class Order extends entity({
  id: primary(),
  title: text(),
  lines: list(json(Line)),
  address: optional(json(Address)),
}) {}

const march = new Date('2026-03-03');
const chair = {
  id: 'chair',
  label: 'Chair',
  note: 'blue',
  added: march,
  touched: march,
  cost: 40,
};
const lamp = {
  id: 'lamp',
  label: 'Lamp',
  note: null,
  added: march,
  touched: march,
  cost: 9,
};
const stored = {
  id: 'o1',
  title: 'Desk',
  lines: [chair, lamp],
  address: { city: 'Lyon', floor: '3', since: march },
};
const change = (patch: Record<string, unknown>) =>
  new RowLifecycle(Order.getFields()).update(patch, stored) as Record<string, any>;

describe('an entity in a field, when its row is changed', () => {
  it('keeps what the server wrote in a line sent back without it', () => {
    const { lines } = change({
      title: 'Desk 2',
      lines: [
        { id: 'chair', label: 'Chair', note: 'blue' },
        { id: 'lamp', label: 'Lamp', note: null },
      ],
    });
    expect(lines).toEqual([chair, lamp]);
  });

  it('is changed like a row: what is not sent stays, and its date of change moves', () => {
    const [line] = change({ lines: [{ id: 'chair', label: 'Armchair' }] }).lines;
    expect(line).toMatchObject({
      label: 'Armchair',
      note: 'blue',
      added: march,
      cost: 40,
    });
    expect(line.touched.getTime()).toBeGreaterThan(march.getTime());
  });

  it('knows a line by its key, wherever it stands in the list', () => {
    const { lines } = change({
      lines: [
        { label: 'Shelf' },
        { id: 'lamp', label: 'Lamp' },
        { id: 'chair', label: 'Chair' },
      ],
    });
    expect(lines[0]).toMatchObject({
      label: 'Shelf',
      id: expect.any(String),
      added: expect.any(Date),
    });
    expect(lines[0].added).not.toEqual(march);
    expect(lines.slice(1)).toEqual([lamp, chair]);
  });

  it('drops a line that is not sent', () => {
    expect(change({ lines: [{ id: 'lamp', label: 'Lamp' }] }).lines).toEqual([lamp]);
  });

  it('with no key, is another value, and only what the server wrote stays', () => {
    expect(change({ address: { city: 'Paris' } }).address).toEqual({
      city: 'Paris',
      since: march,
    });
    expect(change({ address: null }).address).toBeNull();
  });

  it('takes what the server itself writes', () => {
    expect(
      change({ lines: [{ ...chair, cost: 50, added: new Date(0) }] }).lines[0],
    ).toMatchObject({ cost: 50, added: new Date(0) });
  });

  it('says when it has to read the row first', () => {
    const lifecycle = new RowLifecycle(Order.getFields());
    expect(lifecycle.needsStored({ title: 'a' })).toBe(false);
    expect(lifecycle.needsStored({ lines: [] })).toBe(true);
    expect(lifecycle.needsStored({ address: null })).toBe(false);
  });
});

describe('a field written once, in an entity in a field', () => {
  class Seat extends entity({
    id: primary(),
    label: text(),
    number: immutable(text()),
  }) {}
  class Coded extends entity({
    code: primary(text()),
    label: text(),
    number: immutable(text()),
  }) {}
  class Room extends entity({
    id: primary(),
    seats: list(json(Seat)),
    coded: list(json(Coded)),
    first: optional(json(Seat)),
  }) {}
  const row = {
    id: 'r',
    seats: [{ id: 's1', label: 'a', number: '2' }],
    coded: [{ code: 'A', label: 'a', number: '2' }],
    first: { id: 's1', label: 'a', number: '2' },
  };
  const rooms = new RowLifecycle(Room.getFields());

  it.each<[string, Record<string, unknown>, string]>([
    ['in a list', { seats: [{ id: 's1', number: '3' }] }, 'seats.0.number: Immutable'],
    [
      'in a list whose keys are written by hand',
      { coded: [{ code: 'A', number: '3' }] },
      'coded.0.number: Immutable',
    ],
    ['alone', { first: { id: 's1', number: '3' } }, 'first.number: Immutable'],
  ])('is refused in one that is stored: %s', (_where, patch, refusal) => {
    expect(Room.partial().validate(patch).success).toBe(true);
    expect(() => rooms.update(patch, row)).toThrow(refusal);
    expect(() => rooms.upsert(patch, row)).not.toThrow();
  });

  it('stays when it is left out, or written as it was', () => {
    expect(rooms.update({ coded: [{ code: 'A', label: 'b' }] }, row).coded).toEqual([
      { code: 'A', label: 'b', number: '2' },
    ]);
    expect(
      rooms.update({ coded: [{ code: 'A', label: 'b', number: '2' }] }, row).coded,
    ).toEqual([{ code: 'A', label: 'b', number: '2' }]);
  });

  it('is never confirmed to who guesses a hidden one', () => {
    class Safe extends entity({ id: primary(), pin: writeOnly(immutable(text())) }) {}
    class Bank extends entity({ id: primary(), safes: list(json(Safe)) }) {}
    const guess = (pin: string) => () =>
      new RowLifecycle(Bank.getFields()).update(
        { safes: [{ id: 's', pin }] },
        { id: 'b', safes: [{ id: 's', pin: '1234' }] },
      );
    expect(guess('0000')).toThrow('safes.0.pin: Immutable');
    expect(guess('1234')).toThrow('safes.0.pin: Immutable');
  });

  it('is left alone when what holds it is changed', () => {
    class Inner extends entity({ id: primary(), pin: writeOnly(immutable(text())) }) {}
    class Middle extends entity({
      id: primary(),
      label: text(),
      inner: json(Inner),
      others: list(json(Inner)),
    }) {}
    class Outer extends entity({ id: primary(), middle: json(Middle) }) {}
    const inner = { id: 'i', pin: '1234' };
    const kept = { id: 'o', middle: { id: 'm', label: 'a', inner, others: [inner] } };
    const changed = new RowLifecycle(Outer.getFields()).update(
      { middle: { id: 'm', label: 'b' } },
      kept,
    );

    expect(changed.middle).toEqual({ id: 'm', label: 'b', inner, others: [inner] });
  });

  it('is asked for in a line the server fills too', () => {
    class Item extends entity({
      id: primary(),
      label: text(),
      stock: readOnly(number()),
    }) {}
    class Shelf extends entity({ id: primary(), items: list(json(Item)) }) {}
    const said = (byServer: boolean, item: object) =>
      new InputValidator(Shelf.getFields(), { byServer }).validate({ items: [item] });
    expect(said(false, { label: 'a' }).success).toBe(true);
    expect(said(true, { label: 'a' })).toMatchObject({
      errors: [{ path: ['items', '0', 'stock'], message: 'Required' }],
    });
    expect(said(true, { label: 'a', stock: 1 }).success).toBe(true);
  });

  it('is written in a new one, and asked for', () => {
    expect(
      rooms.update({ coded: [{ code: 'B', label: 'b', number: '9' }] }, row).coded,
    ).toEqual([{ code: 'B', label: 'b', number: '9' }]);
    expect(() => rooms.update({ coded: [{ code: 'B', label: 'b' }] }, row)).toThrow(
      'coded.0.number: Required',
    );
  });
});

describe('the entities kept in a field', () => {
  class Box extends entity({
    id: primary(),
    order: optional(json(Order)),
    note: optional(text()),
  }) {}

  it('are known from the entity that holds them, at any depth', () => {
    expect(
      EmbeddedShape.entitiesIn(Box).map(({ path, entity: kept }) => [
        path.join('.'),
        kept.name,
      ]),
    ).toEqual([
      ['order', 'Order'],
      ['order.lines', 'Line'],
      ['order.address', 'Address'],
    ]);
  });
});

describe('an entity sent in part, in a change', () => {
  const patch = Order.partial();
  const said = (input: unknown) => {
    const verdict = patch.validate(input);

    return verdict.success
      ? []
      : verdict.errors.map(({ path, message }) => `${path.join('.')}: ${message}`);
  };

  it('may leave out what stays, when it carries its key', () => {
    expect(said({ lines: [{ id: 'chair' }] })).toEqual([]);
    expect(() => change({ lines: [{ note: 'x' }] })).toThrow('lines.0.label: Required');
    expect(said({ lines: [{ id: 'chair', nope: 1 }] })).toEqual([
      'lines.0.nope: Unknown field',
    ]);
  });

  it('is asked for whole when nothing says which one it is', () => {
    expect(said({ lines: [{ note: 'x' }] })).toEqual(['lines.0.label: Required']);
    expect(said({ address: {} })).toEqual(['address.city: Required']);
  });

  it('is known by a key that is a date, in code or in text', () => {
    class Day extends entity({
      day: primary(date()),
      seat: immutable(text()),
      label: text(),
      issued: created(),
    }) {}
    class Calendar extends entity({ id: primary(), days: list(json(Day)) }) {}
    const lifecycle = new RowLifecycle(Calendar.getFields());
    for (const kept of [march, march.toISOString()]) {
      const row = {
        id: 'c',
        days: [{ day: kept, seat: 'A', label: 'a', issued: march }],
      };
      expect(
        (lifecycle.update({ days: [{ day: new Date(march), label: 'b' }] }, row) as any)
          .days[0],
      ).toMatchObject({ seat: 'A', label: 'b', issued: march });
      expect(() =>
        lifecycle.update({ days: [{ day: new Date(march), seat: 'B' }] }, row),
      ).toThrow('days.0.seat: Immutable');
    }
    expect(
      Calendar.partial().validate({
        days: [march, march].map((day) => ({ day: day.toISOString(), label: 'a' })),
      }).success,
    ).toBe(false);
  });

  it('is refused when nothing stored has that key', () => {
    expect(() =>
      change({ lines: [{ id: 'chair' }, { id: 'ghost', note: 'x' }] }),
    ).toThrow('lines.1.label: Required');
  });

  it('is refused under a key given twice, sent or stored', () => {
    expect(
      said({ lines: [chair, chair].map(({ id, label }) => ({ id, label })) }),
    ).toEqual(['lines.1.id: Given twice']);
    expect(
      Order.validate({ title: 'a', lines: [{ label: 'a' }, { label: 'a' }] }).success,
    ).toBe(true);
  });
});
