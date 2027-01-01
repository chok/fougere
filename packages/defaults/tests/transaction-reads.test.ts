/**
 * What a service reads with its own repository while a `Transaction` runs: the rows as the transaction sees them. SQLite
 * has one connection, which the transaction holds, so a read outside it waited for it forever.
 */
import {
  createApp,
  createLocalRunner,
  frond,
  Invocation,
  Key,
  type Repository,
  type Transaction,
} from '@fougere/core';
import { createSqliteSource } from '@fougere/adapter-sql';
import { entity, primary, text } from '@fougere/schema';
import { describe, expect, it } from 'vitest';
import { storageFrom } from '../src/storage/resolveStorage.js';

class Post extends entity({ id: primary(), title: text() }) {}
class PostTitle extends Post.pick('title') {}
class Tag extends entity({ id: primary(), name: text() }) {}

class Reader {
  constructor(
    private posts: Repository<Post>,
    private tags: Repository<Tag>,
  ) {}

  async counts(): Promise<[number, number]> {
    return [(await this.posts.list()).length, (await this.tags.list()).length];
  }

  titles(): Promise<object[]> {
    return this.posts.output(PostTitle).list();
  }
}

class PublishHandler {
  constructor(
    private transaction: Transaction<[Post]>,
    private reader: Reader,
  ) {}

  async publish(): Promise<unknown> {
    const inside = await this.transaction.run(async ([posts]) => {
      await posts.create({ id: 'p1', title: 'Pnin' });

      return {
        counts: await this.reader.counts(),
        titles: [...(await this.reader.titles())],
      };
    });

    return { inside, after: await this.reader.counts() };
  }

  async fail(): Promise<unknown> {
    await this.transaction
      .run(async ([posts]) => {
        await posts.create({ id: 'p1', title: 'Pnin' });
        throw new Error('stopped');
      })
      .catch(() => {});

    return this.reader.counts();
  }
}

async function boot() {
  const storage = storageFrom({
    main: { source: createSqliteSource({ path: ':memory:' }) },
  });
  const app = await createApp({
    ...storage,
    fronds: [
      frond('blog', {
        entities: [Post, Tag],
        providers: [{ ctor: Reader, deps: ['Repository<Post>', 'Repository<Tag>'] }],
        handlers: [
          {
            ctor: PublishHandler,
            deps: [Key.transaction(['Post']), 'Reader'],
            operations: { publish: { params: {} }, fail: { params: {} } },
          },
        ],
      } as never),
    ],
    pending: undefined,
  } as never);
  await storage.migrate!(app);
  const run = (op: string) =>
    createLocalRunner(app)({ address: 'publish', op }, Invocation.empty);

  return {
    run,
    async [Symbol.asyncDispose]() {
      await app.dispose();
      await storage.close!();
    },
  };
}

describe('a repository read inside a Transaction that did not hand it', () => {
  it('sees what the transaction wrote, an entity it does not list and a view included', async () => {
    await using app = await boot();

    expect(await app.run('publish')).toEqual({
      inside: { counts: [1, 0], titles: [{ title: 'Pnin' }] },
      after: [1, 0],
    });
  });

  it('sees nothing of it once it was taken back', async () => {
    await using app = await boot();

    expect(await app.run('fail')).toEqual([0, 0]);
  });
});
