/**
 * What a boot reads before it serves: the database against the entities, and nothing written.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { entity, primary, text, number, ref, unique } from '@fougere/schema';
import { createSqliteSource, type SqliteSource } from '../src/sqlite/SqliteSource.js';
import { DatabaseSchema } from '../src/schema/DatabaseSchema.js';

class Author extends entity({ id: primary(), name: text() }) {}
class PostV1 extends entity({ id: primary(), body: text() }) {}
class PostV2 extends entity({
  id: primary(),
  content: text(),
  views: number({ default: 0 }),
  slug: unique(text({ default: '' })),
}) {}
class Comment extends entity({ id: primary(), authorId: ref(Author) }) {}

const appOf = (entityClass: unknown, name = 'post') => ({
  entities: new Map([[name, entityClass]]),
});

let source: SqliteSource;
beforeEach(() => {
  source = createSqliteSource({ path: ':memory:' });
});

describe('what a boot refuses on', () => {
  it('names a missing table, and writes nothing', async () => {
    expect(await source.pending(appOf(PostV1) as never)).toEqual(['posts — no table']);
    expect((await source.database.readSchema()).has('posts')).toBe(false);
  });

  it('names a missing column, and never an index — a name pass cannot see one', async () => {
    await source.database.migrate(appOf(PostV1) as never);

    expect(await source.pending(appOf(PostV2) as never)).toEqual([
      'posts.content — no column',
      'posts.views — no column',
      'posts.slug — no column',
    ]);
  });

  it('is empty once the pass has run', async () => {
    await source.database.migrate(appOf(PostV2) as never);

    expect(await source.pending(appOf(PostV2) as never)).toEqual([]);
  });

  it('reads a table whose key names an entity this process never saw', async () => {
    const carried = { ...appOf(Comment, 'comment'), elsewhere: [] };

    expect(await source.pending(carried as never)).toEqual(['comments — no table']);
  });
});

describe('an undeclared column', () => {
  it('names a column a table keeps while it gains another — what an undeclared rename looks like', async () => {
    await source.database.migrate(appOf(PostV1) as never);
    const [posts] = source.database.tables(appOf(PostV2) as never).all;
    const found = (await source.database.readSchema()).undeclaredColumns(posts!);

    expect(found).toEqual({ columns: ['body'], added: ['content', 'views', 'slug'] });
  });
});

describe('a step against a database the additive pass has not reached', () => {
  it('skips a rename on a table that is not there — it will be created at its final shape', () => {
    const step = {
      entities: {
        post: {
          changes: [{ kind: 'renamed', from: 'body', to: 'content' }],
          ambiguous: [],
        },
      },
      entitiesAdded: [],
      entitiesRemoved: [],
    };

    expect(
      source.database.plan(step as never, appOf(PostV2) as never, new DatabaseSchema())
        .changes,
    ).toEqual([]);
  });
});
