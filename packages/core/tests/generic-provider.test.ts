/** A generic class of `services/` is built once per type it is asked for. */
import { describe, expect, it } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import {
  createApp,
  createLocalRunner,
  frond,
  Invocation,
  Repository,
  type Dependency,
  type StorageFactory,
} from '../src/index.js';

class Post extends entity({ id: primary(), title: text() }) {}
class User extends entity({ id: primary(), name: text() }) {}

class Ranked<T> {
  constructor(private readonly repository: Repository<T>) {}
  async search(): Promise<T[]> {
    return this.repository.list();
  }
}
class Counted<T> {
  constructor(private readonly ranked: Ranked<T>) {}
  async count(): Promise<number> {
    return (await this.ranked.search()).length;
  }
}
class FeedHandler {
  constructor(
    readonly posts: Ranked<Post>,
    readonly users: Ranked<User>,
    readonly counted: Counted<User>,
  ) {}
  async list() {
    return [...(await this.posts.search()), ...(await this.users.search())].map((row) =>
      Object.keys(row).join(),
    );
  }
  async findCount() {
    return this.counted.count();
  }
}

const storageFactory = ((schema: { name: string }) => ({
  list: async () => [schema.name === 'Post' ? { title: 'a' } : { name: 'b' }],
})) as unknown as StorageFactory;

const feed = (deps: string[]) =>
  frond('feed', {
    entities: [Post, User],
    providers: [
      { ctor: Ranked, generics: ['T'], deps: ['Repository<T>'] },
      { ctor: Counted, generics: ['T'], deps: ['Ranked<T>'] },
    ],
    handlers: [
      {
        ctor: FeedHandler,
        deps,
        operations: { list: { params: {} }, findCount: { params: {}, output: 'number' } },
      },
    ],
  });

describe('a generic class of services/', () => {
  it('is handed the repository of the type it is asked for, through another generic too', async () => {
    await using app = await createApp({
      fronds: [feed(['Ranked<Post>', 'Ranked<User>', 'Counted<User>'])],
      storageFactory,
    });
    const run = createLocalRunner(app);

    expect(await run({ address: 'feed', op: 'list' }, Invocation.empty)).toEqual([
      'title',
      'name',
    ]);
    expect(await run({ address: 'feed', op: 'findCount' }, Invocation.empty)).toBe(1);
  });

  it('is handed the repository of the entity a view is cut from', async () => {
    class PostCard extends Post.pick('title') {}
    const reading = (dep: Dependency) =>
      frond('feed', {
        entities: [Post, User],
        providers: [
          { ctor: Ranked, generics: ['T'], deps: [['Repository', 'T']] },
          { ctor: Counted, generics: ['T'], deps: [['Ranked', 'T']] },
        ],
        handlers: [
          {
            ctor: CountHandler,
            deps: [dep],
            operations: { findCount: { params: {}, output: 'number' } },
          },
        ],
      });
    class CountHandler {
      constructor(readonly counted: Counted<PostCard>) {}
      async findCount() {
        return this.counted.count();
      }
    }
    await using app = await createApp({
      fronds: [reading(['Counted', PostCard])],
      storageFactory,
    });

    expect(
      await createLocalRunner(app)(
        { address: 'count', op: 'findCount' },
        Invocation.empty,
      ),
    ).toBe(1);
  });

  it('refuses the boot for a type that is no entity', async () => {
    await expect(
      createApp({
        fronds: [feed(['Ranked<Post>', 'Ranked<Ghost>', 'Counted<User>'])],
        storageFactory,
      }),
    ).rejects.toThrow(/Ranked asks for Repository<Ghost>/);
  });

  it('is built in the frond that extends the one declaring it', async () => {
    const shared = frond('shared', {
      providers: [{ ctor: Ranked, generics: ['T'], deps: ['Repository<T>'] }],
    });
    const { providers: _, ...child } = feed([
      'Ranked<Post>',
      'Ranked<User>',
      'Counted<User>',
    ]);
    const withCounted = {
      ...child,
      providers: [
        {
          ctor: Counted,
          generics: ['T'],
          asks: [['Ranked', 'T'] as const],
          deps: ['Ranked<T>'],
          filePath: '',
        },
      ],
    };
    await using app = await createApp({
      fronds: [shared, withCounted],
      under: { feed: { extends: 'shared' } },
      storageFactory,
    });

    expect(
      await createLocalRunner(app)({ address: 'feed', op: 'list' }, Invocation.empty),
    ).toEqual(['title', 'name']);
  });
});
