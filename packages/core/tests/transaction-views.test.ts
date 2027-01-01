import { Key } from '../src/wire/Key.js';
import { describe, expect, it } from 'vitest';
import type { Container } from '@fougere/container';
import { entity, optional, primary, ref, text } from '@fougere/schema';
import {
  createApp,
  frond,
  storageOver,
  type App,
  type FrondDescriptor,
  type Storage,
  type Store,
  type Transaction,
} from '../src/index.js';
import { mapStore } from './memory.js';

class Author extends entity({ id: primary(), bio: text() }) {}
const ShopAuthor = class Author extends entity({ id: primary(), discount: text() }) {};

class Publishing {
  constructor(readonly authors: Transaction<[Author]>) {}
}

const publishing = { ctor: Publishing, deps: [Key.transaction(['Author'])] };
const blog = frond('blog', { entities: [Author], providers: [publishing] });
const shop = frond('shop', { entities: [ShopAuthor] });
const editorial = frond('editorial', { providers: [publishing] });

function boot(fronds: FrondDescriptor[], remotes?: Record<string, string>) {
  const authors = mapStore();

  return createApp({
    fronds,
    storageFactory: storageOver(() => authors),
    remotes,
    remoteTransport: () => async () => undefined,
  });
}

const frameOf = (app: App, name: string) =>
  app.resolve<Container>(`frond:${name}`).resolve<Publishing>('Publishing').authors;

describe('Transaction over a shared table', () => {
  it('requires bio when blog opens the frame', async () => {
    await using app = await boot([blog, shop]);

    await expect(
      frameOf(app, 'blog').run(([authors]) => authors.create({})),
    ).rejects.toThrow(/bio/);
  });

  it('refuses a field only shop declares even when shop is listed first', async () => {
    await using app = await boot([shop, blog]);
    const row = { bio: 'Poet', discount: 'staff' };

    await expect(
      frameOf(app, 'blog').run(([authors]) => authors.create(row)),
    ).rejects.toThrow(/discount/);
  });

  it('reads a row written by shop through the blog view', async () => {
    await using app = await boot([blog, shop]);
    const sellers = app
      .resolve<Container>('frond:shop')
      .resolve<Storage>('Storage<Author>');
    await sellers.create({ id: 'ada', discount: 'staff' });

    const row = await frameOf(app, 'blog').run(([authors]) => authors.findById('ada'));

    expect(row).toEqual({ id: 'ada' });
  });

  it('uses the local view even when the other frond runs elsewhere', async () => {
    await using app = await boot([blog, shop], { shop: 'mem://shop' });

    await expect(
      frameOf(app, 'blog').run(([authors]) => authors.create({ bio: 'Poet' })),
    ).resolves.toMatchObject({ bio: 'Poet' });
  });

  it('uses the only declaring frond when the opener has no view', async () => {
    await using app = await boot([editorial, blog]);

    await expect(
      frameOf(app, 'editorial').run(([authors]) => authors.create({})),
    ).rejects.toThrow(/bio/);
  });

  it('writes through the table when the opener has no view and several fronds have one', async () => {
    await using app = await boot([editorial, blog, shop]);
    const row = { bio: 'Poet', discount: 'staff' };

    await expect(
      frameOf(app, 'editorial').run(([authors]) => authors.create(row)),
    ).resolves.toMatchObject({ bio: 'Poet', discount: 'staff' });
  });

  it('boots a parent whose provider opens the frame for its children', async () => {
    const shared = frond('shared', { providers: [publishing] });
    const child = frond('blog', { entities: [Author] });
    await using app = await createApp({
      fronds: [shared, child, shop],
      under: { blog: { extends: 'shared' }, shop: { extends: 'shared' } },
      storageFactory: storageOver(mapStore),
    });

    expect(app.fronds.map((one) => one.name)).toContain('shared');
  });

  it('releases what another view names when a delete runs inside the frame', async () => {
    class Publisher extends entity({ id: primary(), name: text() }) {}
    const ReferringAuthor = class Author extends entity({
      id: primary(),
      publisherId: optional(ref(Publisher, { onDelete: 'set null' })),
    }) {};
    class Desk {
      constructor(readonly both: Transaction<[Publisher, Author]>) {}
    }
    const desk = { ctor: Desk, deps: [Key.transaction(['Publisher', 'Author'])] };
    const press = frond('blog', { entities: [Publisher, Author], providers: [desk] });
    const catalog = frond('shop', { entities: [ReferringAuthor] });
    const tables = new Map<string, Store>();
    const byTable = storageOver(
      (_view, name) => tables.get(name) ?? tables.set(name, mapStore()).get(name)!,
    );
    await using app = await createApp({
      fronds: [press, catalog],
      storageFactory: byTable,
    });
    const publishers = app
      .resolve<Container>('frond:blog')
      .resolve<Storage>('Storage<Publisher>');
    const authors = app
      .resolve<Container>('frond:shop')
      .resolve<Storage>('Storage<Author>');
    await publishers.create({ id: 'p', name: 'Gallimard' });
    await authors.create({ id: 'a', publisherId: 'p' });

    await app
      .resolve<Container>('frond:blog')
      .resolve<Desk>('Desk')
      .both.run(([publishing]) => publishing.delete('p'));

    expect(await authors.findById('a')).toMatchObject({ id: 'a', publisherId: null });
  });
});
