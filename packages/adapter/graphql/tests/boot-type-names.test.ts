/** Two GraphQL types under one name refuse the boot, naming what each is built from. */
import { describe, expect, it } from 'vitest';
import { entity, oneOf, primary, text } from '@fougere/schema';
import { Crud, createApp, crud, frond, storageOver, type Values } from '@fougere/core';
import '../src/index.js';

const memory = storageOver(() => {
  const rows = new Map<string, Values>();

  return {
    client: rows,
    get: async (key) => rows.get(key),
    has: async (key) => rows.has(key),
    set: async (key, values) => void rows.set(key, values),
    delete: async (key) => rows.delete(key),
    all: async () => [...rows.values()],
  };
});

const boot = (fronds: unknown[]) =>
  createApp({ fronds, storageFactory: memory, protocols: { graphql: {} } } as never);

describe('a GraphQL type name', () => {
  it('refuses the boot when the choices of a field would take the name of an entity', async () => {
    class Order extends entity({ id: primary(), status: oneOf('open', 'closed') }) {}
    class OrderStatus extends entity({ id: primary(), at: text() }) {}
    class OrderHandler extends Crud<Order> {}
    class OrderStatusHandler extends Crud<OrderStatus> {}
    const shop = frond('shop', {
      entities: [Order, OrderStatus],
      handlers: [crud(OrderHandler, Order), crud(OrderStatusHandler, OrderStatus)],
    });

    await expect(boot([shop])).rejects.toThrow(
      /`ShopOrderStatus`: .*the choices of ShopOrder\.status.*Rename one of them/s,
    );
  });

  it('refuses the boot when the choices of a field named list would take the name of the page', async () => {
    class Note extends entity({ id: primary(), list: oneOf('inbox', 'archive') }) {}
    class NoteHandler extends Crud<Note> {}

    await expect(
      boot([frond('desk', { entities: [Note], handlers: [crud(NoteHandler, Note)] })]),
    ).rejects.toThrow(/`DeskNoteList`/);
  });

  it('boots when no two types meet', async () => {
    class Post extends entity({ id: primary(), status: oneOf('draft', 'published') }) {}
    class PostHandler extends Crud<Post> {}
    await using app = await boot([
      frond('blog', { entities: [Post], handlers: [crud(PostHandler, Post)] }),
    ]);

    expect(app.fronds.map((one) => one.name)).toEqual(['blog']);
  });
});
