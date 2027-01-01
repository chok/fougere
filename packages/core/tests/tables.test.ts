/**
 * Two fronds may each declare an `Author`: each declares the fields it cares about — a view — and the
 * table is their union. A field one leaves out is optional there; a field two declare differently is
 * one column with two shapes, which the boot refuses.
 */
import { describe, it, expect } from 'vitest';
import { entity, number, primary, text } from '@fougere/schema';
import { createApp, createLocalRunner, Crud, frond, Invocation } from '../src/index.js';
import { crud } from './contract.js';
import { SharedTables } from '../src/descriptor/SharedTables.js';
import { memory } from './memory.js';

const named = <T extends abstract new (...args: never[]) => unknown>(
  ctor: T,
  name: string,
): T => Object.defineProperty(ctor, 'name', { value: name });

const BlogAuthor = named(
  class extends entity({ id: primary(), name: text(), pen: text() }) {},
  'Author',
);
const ShopAuthor = named(
  class extends entity({ id: primary(), name: text(), vat: text() }) {},
  'Author',
);
const Contradicting = named(
  class extends entity({ id: primary(), name: number() }) {},
  'Author',
);

const views = (shop: typeof ShopAuthor | typeof Contradicting) => [
  { name: 'blog', entities: [{ name: 'author', entityClass: BlogAuthor }] },
  { name: 'shop', entities: [{ name: 'author', entityClass: shop }] },
];

describe('the table two fronds declare', () => {
  it('is the union of their views, what one leaves out optional', () => {
    const { all: tables, contradictions } = new SharedTables(views(ShopAuthor));
    const table = tables.get('author')!.getFields();

    expect(Object.keys(table).sort()).toEqual(['id', 'name', 'pen', 'vat']);
    expect(contradictions).toEqual([]);
    expect(table.pen!.shape.type).toEqual(['string', 'null']);
    expect(table.name!.shape.type).toBe('string');
  });

  it('refuses the boot when one field is declared two ways, naming it and both fronds', async () => {
    class AuthorHandler extends Crud<never> {}
    class SellerHandler extends Crud<never> {}
    const booting = createApp({
      storageFactory: memory,
      migrates: true,
      fronds: [
        frond('blog', {
          entities: [BlogAuthor],
          handlers: [crud(AuthorHandler, BlogAuthor)],
        }),
        frond('shop', {
          entities: [Contradicting],
          handlers: [crud(SellerHandler, Contradicting)],
        }),
      ],
    } as never);

    await expect(booting).rejects.toThrow(
      /'blog' and 'shop' both declare author\.name, differently/,
    );
  });

  it('refuses a table two fronds do not give the same primary field, naming both', async () => {
    const boot = (shop: ReturnType<typeof entity>) =>
      createApp({
        storageFactory: memory,
        migrates: true,
        fronds: [
          frond('blog', { entities: [BlogAuthor] }),
          frond('shop', { entities: [named(shop, 'Author')] }),
        ],
      } as never);

    await expect(
      boot(class extends entity({ email: primary(text()), vat: text() }) {} as never),
    ).rejects.toThrow(
      /'blog' with id as its primary\(\) and 'shop' with email as its primary\(\)/,
    );
    await expect(boot(class extends entity({ vat: text() }) {} as never)).rejects.toThrow(
      /'blog' with id as its primary\(\) and 'shop' with no primary\(\)/,
    );
  });

  it('is published on the card once per frond, each its own view', async () => {
    class AuthorHandler extends Crud<never> {}
    class SellerHandler extends Crud<never> {}
    await using app = await createApp({
      storageFactory: memory,
      migrates: true,
      fronds: [
        frond('blog', {
          entities: [BlogAuthor],
          handlers: [crud(AuthorHandler, BlogAuthor)],
        }),
        frond('shop', {
          entities: [ShopAuthor],
          handlers: [crud(SellerHandler, ShopAuthor)],
        }),
      ],
    } as never);
    const card = (await createLocalRunner(app)(
      { address: 'rpc', op: 'discover' },
      Invocation.empty,
    )) as {
      fronds: {
        name: string;
        entities: { name: string; schema: { required?: string[] } }[];
      }[];
    };
    const required = (frondName: string) =>
      card.fronds.find((one) => one.name === frondName)!.entities[0]!.schema.required;

    expect(required('blog')).toEqual(expect.arrayContaining(['pen']));
    expect(required('shop')).toEqual(expect.arrayContaining(['vat']));
  });
});
