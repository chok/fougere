import { describe, it, expect } from 'vitest';
import { createContainer } from '@fougere/container';
import { entity, primary, ref, text } from '@fougere/schema';
import { createApp, createLocalRunner, createPeerRunner, frond, Invocation, Repository, storageOver, type Store, type Values } from '../src/index.js';
import emitted from './fixtures-emit/fronds.js';
import type { IdentityCard } from '../src/wire/card/IdentityCard.js';

class Author extends entity({ id: primary(), name: text() }) {}
class Post extends entity({ id: primary(), title: text(), authorId: ref(Author, { onDelete: 'cascade' }) }) {}
class AuthorHandler extends Repository<Author> {}
class PostHandler extends Repository<Post> {}

const mapStore = (): Store => {
  const rows = new Map<string, Values>();

  return {
    client: rows,
    get: async (key) => rows.get(key),
    has: async (key) => rows.has(key),
    set: async (key, values) => { rows.set(key, values); },
    delete: async (key) => rows.delete(key),
    all: async () => [...rows.values()],
  };
};

const blog = async () => {
  const stores = new Map<string, Store>();
  const app = await createApp({
    createContainer,
    storageFactory: storageOver((_entity, name) => stores.get(name) ?? stores.set(name, mapStore()).get(name)!),
    fronds: [frond('blog', {
      entities: [Author, Post],
      handlers: [{ ctor: AuthorHandler, repository: Author }, { ctor: PostHandler, repository: Post }],
    })],
  });
  await app.storageFor('author')!.create({ id: 'ada', name: 'Ada' });
  await app.storageFor('post')!.create({ id: 'p1', title: 'One', authorId: 'ada' });

  return app;
};

const release = { address: 'rpc', op: 'release' };
const releasing = { ...Invocation.empty, params: { entity: 'author', key: 'ada' } };

describe('who may send an rpc message', () => {
  it('refuses a release no other process sent, and deletes nothing', async () => {
    await using app = await blog();

    await expect(createLocalRunner(app)(release, releasing)).rejects.toThrow(/rpc\.release is spoken between processes/);
    expect(await app.storageFor('post')!.list()).toHaveLength(1);
  });

  it('carries out a release another process sent', async () => {
    await using app = await blog();

    expect(await createPeerRunner(app)(release, releasing)).toEqual({ released: true });
    expect(await app.storageFor('post')!.list()).toHaveLength(0);
  });

  it('describes the app to a page, without what only a fact calls', async () => {
    await using app = await createApp({ fronds: emitted, createContainer });
    const discover = { address: 'rpc', op: 'discover' };

    const byProcess = await createPeerRunner(app)(discover, Invocation.empty) as IdentityCard;
    const byPage = await createLocalRunner(app)(discover, Invocation.empty) as IdentityCard;
    const listening = (card: IdentityCard) => card.fronds.flatMap((one) => one.facades.flatMap((facade) => facade.ops))
      .filter((op) => op.listens !== undefined);

    expect(listening(byProcess).length).toBeGreaterThan(0);
    expect(listening(byPage)).toEqual([]);
    expect(byPage.fronds.flatMap((one) => one.facts)).toEqual([]);
  });
});
