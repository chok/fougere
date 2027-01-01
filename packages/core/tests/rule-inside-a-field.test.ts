/** A field is a place an entity may be kept in, like a table or a file: the boot says what it does not enforce. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  entity,
  json,
  list,
  primary,
  ref,
  text,
  unique,
  type SchemaView,
} from '@fougere/schema';
import { createApp, frond } from '../src/index.js';
import { memory } from './memory.js';

class Product extends entity({ id: primary(), name: text() }) {}
class Line extends entity(
  {
    id: primary(),
    code: unique(text()),
    shop: text(),
    sku: text(),
    productId: ref(Product),
  },
  { unique: [['shop', 'sku']] },
) {}
class Order extends entity({
  id: primary(),
  title: unique(text()),
  lines: list(json(Line)),
}) {}
class Basket extends entity({
  id: primary(),
  labels: list(text()),
  chosen: json(Product),
}) {}

const warnings = async (...entities: SchemaView[]): Promise<string[]> => {
  const lines: string[] = [];
  for (const method of ['info', 'log', 'warn', 'error'] as const)
    vi.spyOn(console, method).mockImplementation((...said: unknown[]) => {
      lines.push(said.join(' '));
    });
  await using _app = await createApp({
    storageFactory: memory,
    migrates: true,
    fronds: [frond('shop', { entities })],
  } as never);

  return lines.filter((line) => line.includes('kept in a field of another'));
};

describe('a rule of an entity kept in a field', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is said to be enforced by nothing, where it stands', async () => {
    const said = await warnings(Product, Order);
    expect(said).toHaveLength(1);
    for (const field of [
      'order.lines.code',
      'order.lines.shop',
      'order.lines.sku',
      'order.lines.productId',
    ])
      expect(said[0]).toContain(field);
    expect(said[0]).not.toContain('order.title');
  });

  it('is not spoken of when there is none', async () => {
    expect(await warnings(Product, Basket)).toEqual([]);
  });
});
