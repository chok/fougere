import { describe, expect, it } from 'vitest';
import {
  created,
  entity,
  json,
  list,
  number,
  optional,
  primary,
  readOnly,
  text,
} from '@fougere/schema';
import { createSqliteSource } from '../src/sqlite/SqliteSource.js';

const orders = async (): Promise<any> => {
  const source = createSqliteSource({ path: ':memory:' });
  await source.migrate({ entities: new Map([['order', Order]]) });

  return source.storageFactory(Order, 'order');
};

class Line extends entity({
  id: primary(),
  label: text(),
  added: created(),
  cost: readOnly(optional(number())),
}) {}
class Order extends entity({ id: primary(), title: text(), lines: list(json(Line)) }) {}

describe('an order whose lines are in it, corrected in a form', () => {
  it('keeps the day each line was added, and what the server wrote in it', async () => {
    const storage = await orders();
    const march = new Date('2026-03-03T00:00:00.000Z');
    const order = await storage.create({
      title: 'Desk',
      lines: [
        { label: 'Chair', added: march, cost: 40 },
        { label: 'Lamp', added: march },
      ],
    });
    const sent = Order.partial().validate({
      title: 'Desk 2',
      lines: [
        ...order.lines.map(({ id, label }: any) => ({ id, label })),
        { label: 'Shelf' },
      ],
    });
    expect(sent.success).toBe(true);

    await storage.update(order.id, (sent as { data: Record<string, unknown> }).data);
    const { title, lines } = await storage.findById(order.id);

    expect(title).toBe('Desk 2');
    expect(
      lines.map(({ label, added }: any) => [label, new Date(added) <= march]),
    ).toEqual([
      ['Chair', true],
      ['Lamp', true],
      ['Shelf', false],
    ]);
    expect(lines[0].cost).toBe(40);
    expect(lines.map(({ id }: any) => id).slice(0, 2)).toEqual(
      order.lines.map(({ id }: any) => id),
    );
  });

  it('leaves the lines alone when only the title is sent', async () => {
    const storage = await orders();
    const order = await storage.create({ title: 'Desk', lines: [{ label: 'Chair' }] });
    await storage.update(order.id, { title: 'Desk 2' });

    expect((await storage.findById(order.id)).lines).toEqual(
      JSON.parse(JSON.stringify(order.lines)).map((line: any) => ({
        ...line,
        added: expect.anything(),
      })),
    );
  });

  it.each(['upsert', 'upsertAll'])(
    'keeps the same of a line when the order is written by %s',
    async (gesture) => {
      const storage = await orders();
      const march = new Date('2026-03-03T00:00:00.000Z');
      const order = await storage.create({
        title: 'Desk',
        lines: [{ label: 'Chair', added: march, cost: 40 }],
      });
      const input = {
        id: order.id,
        title: 'Desk 2',
        lines: [{ id: order.lines[0].id, label: 'Armchair' }, { label: 'Lamp' }],
      };
      await storage[gesture](
        gesture === 'upsert'
          ? input
          : [input, { id: 'other', title: 'Shelf', lines: [{ label: 'Board' }] }],
      );
      const { title, lines } = await storage.findById(order.id);

      expect(title).toBe('Desk 2');
      expect(lines[0]).toMatchObject({ label: 'Armchair', cost: 40 });
      expect(new Date(lines[0].added)).toEqual(march);
      expect(lines[1]).toMatchObject({ label: 'Lamp', id: expect.any(String) });
    },
  );
});
