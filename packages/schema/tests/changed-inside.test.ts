import { describe, expect, it } from 'vitest';
import { RowLifecycle, created, entity, json, list, number, optional, primary, readOnly, text, updated } from '../src/index.js';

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
