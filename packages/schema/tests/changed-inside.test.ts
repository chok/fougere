import { describe, expect, it } from 'vitest';
import { EmbeddedShape, RowLifecycle, Visibility, created, entity, immutable, json, list, number, optional, primary, readOnly, text, updated } from '../src/index.js';

class Line extends entity({ id: primary(), label: text(), note: optional(text()), added: created(), touched: updated(), cost: readOnly(optional(number())) }) {}
class Address extends entity({ city: text(), floor: optional(text()), since: created() }) {}
class Order extends entity({ id: primary(), title: text(), lines: list(json(Line)), address: optional(json(Address)) }) {}

const march = new Date('2026-03-03');
const chair = { id: 'chair', label: 'Chair', note: 'blue', added: march, touched: march, cost: 40 };
const lamp = { id: 'lamp', label: 'Lamp', note: null, added: march, touched: march, cost: 9 };
const stored = { id: 'o1', title: 'Desk', lines: [chair, lamp], address: { city: 'Lyon', floor: '3', since: march } };
const change = (patch: Record<string, unknown>) => new RowLifecycle(Order.getFields()).update(patch, stored) as Record<string, any>;

describe('an entity in a field, when its row is changed', () => {
  it('keeps what the server wrote in a line sent back without it', () => {
    const { lines } = change({ title: 'Desk 2', lines: [{ id: 'chair', label: 'Chair', note: 'blue' }, { id: 'lamp', label: 'Lamp', note: null }] });
    expect(lines).toEqual([chair, lamp]);
  });

  it('is changed like a row: what is not sent stays, and its date of change moves', () => {
    const [line] = change({ lines: [{ id: 'chair', label: 'Armchair' }] }).lines;
    expect(line).toMatchObject({ label: 'Armchair', note: 'blue', added: march, cost: 40 });
    expect(line.touched.getTime()).toBeGreaterThan(march.getTime());
  });

  it('knows a line by its key, wherever it stands in the list', () => {
    const { lines } = change({ lines: [{ label: 'Shelf' }, { id: 'lamp', label: 'Lamp' }, { id: 'chair', label: 'Chair' }] });
    expect(lines[0]).toMatchObject({ label: 'Shelf', id: expect.any(String), added: expect.any(Date) });
    expect(lines[0].added).not.toEqual(march);
    expect(lines.slice(1)).toEqual([lamp, chair]);
  });

  it('drops a line that is not sent', () => {
    expect(change({ lines: [{ id: 'lamp', label: 'Lamp' }] }).lines).toEqual([lamp]);
  });

  it('with no key, is another value, and only what the server wrote stays', () => {
    expect(change({ address: { city: 'Paris' } }).address).toEqual({ city: 'Paris', since: march });
    expect(change({ address: null }).address).toBeNull();
  });

  it('takes what the server itself writes', () => {
    expect(change({ lines: [{ ...chair, cost: 50, added: new Date(0) }] }).lines[0]).toMatchObject({ cost: 50, added: new Date(0) });
  });

  it('says when it has to read the row first', () => {
    const lifecycle = new RowLifecycle(Order.getFields());
    expect(lifecycle.needsStored({ title: 'a' })).toBe(false);
    expect(lifecycle.needsStored({ lines: [] })).toBe(true);
    expect(lifecycle.needsStored({ address: null })).toBe(false);
  });
});

describe('a field written once, in an entity in a field', () => {
  class Seat extends entity({ id: primary(), label: text(), number: immutable(text()) }) {}
  class Room extends entity({ id: primary(), name: text(), seats: list(json(Seat)), first: optional(json(Seat)) }) {}
  const refusals = (schema: { validate(input: unknown): any }, input: unknown) => {
    const verdict = schema.validate(input);

    return verdict.success ? [] : verdict.errors.map(({ path, message }: any) => `${path.join('.')}: ${message}`);
  };

  it('is refused in one that was there, as in a row', () => {
    expect(refusals(Seat.partial(), { number: '2' })).toEqual(['number: Immutable']);
    expect(refusals(Room.partial(), { seats: [{ id: 's1', label: 'a', number: '2' }] })).toEqual(['seats.0.number: Immutable']);
    expect(refusals(Room.partial(), { first: { id: 's1', label: 'a', number: '2' } })).toEqual(['first.number: Immutable']);
  });

  it('is written in a new one, by a change or by a creation', () => {
    expect(refusals(Room.partial(), { seats: [{ label: 'a', number: '2' }] })).toEqual([]);
    expect(refusals(Room, { name: 'r', seats: [{ id: 's1', label: 'a', number: '2' }] })).toEqual([]);
  });

  it('is not sent back by a form, and stays', () => {
    const row = { id: 'r', name: 'r', seats: [{ id: 's1', label: 'a', number: '2' }], first: null };
    const { id: _id, ...sent } = Visibility.of(Room.getFields()).toSend(row) as Record<string, any>;
    expect(sent.seats).toEqual([{ id: 's1', label: 'a' }]);
    expect((new RowLifecycle(Room.getFields()).update({ seats: [{ id: 's1', label: 'b' }] }, row) as any).seats).toEqual([{ id: 's1', label: 'b', number: '2' }]);
  });
});

describe('the entities kept in a field', () => {
  class Box extends entity({ id: primary(), order: optional(json(Order)), note: optional(text()) }) {}

  it('are known from the entity that holds them, at any depth', () => {
    expect(EmbeddedShape.entitiesIn(Box).map(({ path, entity: kept }) => [path.join('.'), kept.name]))
      .toEqual([['order', 'Order'], ['order.lines', 'Line'], ['order.address', 'Address']]);
  });
});

describe('an entity sent in part, in a change', () => {
  const patch = Order.partial();
  const said = (input: unknown) => {
    const verdict = patch.validate(input);

    return verdict.success ? [] : verdict.errors.map(({ path, message }) => `${path.join('.')}: ${message}`);
  };

  it('may leave out what stays, when it carries its key', () => {
    expect(said({ lines: [{ id: 'chair' }] })).toEqual([]);
    expect(said({ lines: [{ note: 'x' }] })).toEqual(['lines.0.label: Required']);
    expect(said({ lines: [{ id: 'chair', nope: 1 }] })).toEqual(['lines.0.nope: Unknown field']);
  });

  it('is refused when nothing stored has that key', () => {
    expect(() => change({ lines: [{ id: 'chair' }, { id: 'ghost', note: 'x' }] })).toThrow('lines.1.label: Required');
  });

  it('is refused under a key given twice, sent or stored', () => {
    expect(said({ lines: [chair, chair].map(({ id, label }) => ({ id, label })) })).toEqual(['lines.1.id: Given twice']);
    expect(Order.validate({ title: 'a', lines: [{ label: 'a' }, { label: 'a' }] }).success).toBe(true);
  });
});
