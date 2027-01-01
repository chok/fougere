/** `client({ … })` — a typed, read-only query over the entities a repository names. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bool, created, entity, number, primary, ref, text } from '@fougere/schema';
import {
  createApp,
  frond,
  migrating,
  Repository,
  Storage,
  type App,
  type FrondDescriptor,
  type SourceConfig,
} from '@fougere/core';
import { into } from '@fougere/adapter-sql';
import { resolveStorage } from '../src/storage/resolveStorage.js';

class User extends entity({ id: primary(), email: text() }) {}
class Author extends entity({ id: primary(), name: text() }) {}
class Post extends entity({
  id: primary(),
  title: text(),
  body: text(),
  views: number({ integer: true }),
  pinned: bool(),
  authorId: ref(Author),
  createdAt: created(),
}) {}
class PostCard extends Post.pick('id', 'title') {}
class Pinned extends entity({ title: text(), pinned: bool(), createdAt: created() }) {}
class AuthorViews extends entity({ name: text(), totalViews: number() }) {}

class PostRepository extends Repository<Post> {
  titles() {
    return this.client({ posts: Post })
      .selectFrom('posts')
      .select('title')
      .orderBy('title')
      .execute();
  }

  viewsByAuthor(): Promise<AuthorViews[]> {
    return this.client({ post: Post, author: Author })
      .selectFrom('post')
      .innerJoin('author', 'author.id', 'post.author_id')
      .select(({ fn }) => ['author.name', fn.sum('post.views').as('total_views')])
      .groupBy('author.name')
      .$call(into(AuthorViews));
  }

  pinned(): Promise<Pinned[]> {
    return this.client({ p: Post })
      .selectFrom('p')
      .select(['title', 'pinned', 'created_at'])
      .where('title', '=', 'B')
      .$call(into(Pinned));
  }

  busiest() {
    return this.client({ post: Post })
      .selectFrom('post as one')
      .where('one.views', '=', (eb) =>
        eb.selectFrom('post').select(({ fn }) => fn.max('post.views').as('most')),
      )
      .selectAll()
      .execute();
  }

  emails() {
    return this.client({ user: User }).selectFrom('user').select('email').execute();
  }

  cards() {
    return this.client({ card: PostCard }).selectFrom('card').select('title').execute();
  }

  raw(): unknown {
    return this.client();
  }
}

const fronds: FrondDescriptor[] = [
  frond('blog', {
    entities: [Post, Author],
    providers: [{ ctor: PostRepository, deps: ['Storage<Post>'] }],
  }),
  frond('auth', { entities: [User] }),
];

async function boot(sources: Record<string, SourceConfig> | undefined) {
  const storage = resolveStorage(sources as never);
  const app = await createApp({
    fronds,
    storageFactory: storage.storageFactory,
    sourceOf: storage.sourceOf,
    extensions: storage.migrate ? [migrating(storage.migrate)] : [],
    onDispose: storage.close,
  });
  const posts = app
    .resolve<{ resolve(key: string): PostRepository }>('frond:blog')
    .resolve('Repository<Post>');

  return { app, posts };
}

describe('a query over the entities of a frond', () => {
  let app: App;
  let posts: PostRepository;

  beforeAll(async () => {
    ({ app, posts } = await boot({
      main: { type: 'sqlite', path: ':memory:' } as never,
    }));
    const ann = await app.storageFor<Author>('author')!.create({ name: 'Ann' });
    await posts.create({
      title: 'A',
      body: 'a',
      views: 2,
      pinned: false,
      authorId: ann.id,
    });
    await posts.create({
      title: 'B',
      body: 'b',
      views: 3,
      pinned: true,
      authorId: ann.id,
    });
  });
  afterAll(() => app.dispose());

  it('reads an entity under its own table name', async () => {
    expect(await posts.titles()).toEqual([{ title: 'A' }, { title: 'B' }]);
  });

  it('joins and groups, and ends on a schema', async () => {
    expect(await posts.viewsByAuthor()).toEqual([{ name: 'Ann', totalViews: 5 }]);
  });

  it('converts a date and a boolean through the schema', async () => {
    const [row] = await posts.pinned();

    expect(row!.pinned).toBe(true);
    expect(row!.createdAt).toBeInstanceOf(Date);
  });

  it('takes another alias, and a subquery over the same name', async () => {
    expect((await posts.busiest()).map((row) => row.title)).toEqual(['B']);
  });

  it('refuses the entity of another frond, and names the facade to call', () => {
    expect(() => posts.emails()).toThrow(
      /User belongs to the frond 'auth'[\s\S]*call the facade of 'auth'/,
    );
  });

  it('refuses a view, which has no rows of its own', () => {
    expect(() => posts.cards()).toThrow(/PostCard is not an entity of this app/);
  });

  it('hands over the engine itself when no entity is named', () => {
    expect(posts.raw()).toHaveProperty('insertInto');
  });

  it('only reads', () => {
    expect(Object.keys(posts.client({ post: Post }))).toEqual(['selectFrom']);
  });
});

describe('a query that cannot run', () => {
  it('names the two sources one query cannot read', async () => {
    const { app, posts } = await boot({
      main: { type: 'sqlite', path: ':memory:' } as never,
      people: { type: 'sqlite', path: ':memory:', rows: ['Author'] } as never,
    });

    expect(() => posts.viewsByAuthor()).toThrow(
      /post is in the source 'main' and author in the source 'people'/,
    );
    await app.dispose();
  });

  it('says so when the rows are in memory', async () => {
    const { app, posts } = await boot(undefined);

    expect(() => posts.titles()).toThrow(/which takes no query/);
    await app.dispose();
  });
});

export function refusedByTheCompiler(posts: PostRepository): void {
  const db = posts.client({ post: Post });
  // @ts-expect-error — `titel` is no column of Post.
  db.selectFrom('post').select('titel');
  // @ts-expect-error — `author` was not named.
  db.selectFrom('author');
  // @ts-expect-error — a query only reads.
  db.insertInto('post');
  posts
    .client({ author: Author })
    .selectFrom('author')
    .select('name')
    // @ts-expect-error — the schema asks for `totalViews`, which the query leaves out.
    .$call(into(AuthorViews));
  void posts
    .output(PostCard)
    .findById('x')
    // @ts-expect-error — PostCard has no `body`.
    .then((card) => card?.body);
}

describe('a query, behind a class standing in front of `Storage`', () => {
  class ArticleRepository extends Repository<Post> {
    titles() {
      return this.client({ post: Post }).selectFrom('post').select('title').execute();
    }
  }
  class OnlyPinned extends Storage {}
  class Audited extends Storage {
    static asked: string[] = [];
    constructor(private inner: Storage) {
      super(inner);
    }
    override client(entities?: object) {
      Audited.asked.push(...Object.keys(entities ?? {}));

      return this.inner.client(entities as never);
    }
  }
  const boot = async (wrapper: typeof OnlyPinned | typeof Audited) => {
    const storage = resolveStorage({ main: { type: 'sqlite', path: ':memory:' } });

    return createApp({
      storageFactory: storage.storageFactory,
      sourceOf: storage.sourceOf,
      onDispose: storage.close,
      extensions: [migrating(storage.migrate)],
      fronds: [
        frond('blog', {
          entities: [Post, Author],
          providers: [
            { ctor: ArticleRepository, deps: ['Storage<Post>'] },
            { ctor: wrapper, deps: ['Storage'] },
          ],
        }),
      ],
    });
  };
  const articles = (app: Awaited<ReturnType<typeof boot>>) =>
    app
      .resolve<{ resolve(key: string): ArticleRepository }>('frond:blog')
      .resolve('Repository<Post>');

  it('is refused, naming the class that would not see it', async () => {
    await using app = await boot(OnlyPinned);

    expect(() => articles(app).titles()).toThrow(
      /OnlyPinned stands in front of Storage and writes no client\(\)/,
    );
  });

  it('goes through the class that writes `client`', async () => {
    await using app = await boot(Audited);

    expect(await articles(app).titles()).toEqual([]);
    expect(Audited.asked).toEqual(['post']);
  });
});
