/**
 * What the shape says, held by the storage — against a real SQLite database.
 *
 * The façade already refuses a bad value a client proposes. What is tested here is
 * the other path: a handler writing straight through the storage, which is exactly where
 * `oneOf('draft','published')` used to let `'brouillon'` land and stay.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  entity,
  Field,
  primary,
  text,
  number,
  oneOf,
  optional,
  created,
} from '@fougere/schema';
import { Table, dialects } from '../src/index.js';
import { createSqliteSource, type SqliteSource } from '../src/sqlite/SqliteSource.js';

class Post extends entity({
  id: primary(),
  title: text({ min: 3, max: 20 }),
  status: oneOf('draft', 'published'),
  score: number({ min: 0, max: 100 }),
  note: optional(text({ max: 5 })),
  createdAt: created(),
}) {}

let setup: SqliteSource;
let storage: any;

beforeEach(async () => {
  setup = createSqliteSource({ path: ':memory:' });
  await setup.migrate({ entities: new Map([['post', Post]]) });
  storage = setup.storageFactory(Post, 'post');
});

const valid = { title: 'Hello', status: 'draft', score: 10 };

describe('a value the shape forbids does not land', () => {
  it('accepts what the shape allows', async () => {
    await expect(storage.create(valid)).resolves.toBeTruthy();
  });

  it('refuses a value outside oneOf — the case that used to persist in silence', async () => {
    await expect(storage.create({ ...valid, status: 'brouillon' })).rejects.toThrow();
  });

  it('refuses a string under its minimum and over its maximum', async () => {
    await expect(storage.create({ ...valid, title: 'ab' })).rejects.toThrow();
    await expect(storage.create({ ...valid, title: 'x'.repeat(21) })).rejects.toThrow();
  });

  it('refuses a number outside its bounds', async () => {
    await expect(storage.create({ ...valid, score: -1 })).rejects.toThrow();
    await expect(storage.create({ ...valid, score: 101 })).rejects.toThrow();
  });

  it('refuses on update too — the rule is not about creation', async () => {
    const post = await storage.create(valid);

    await expect(storage.update(post.id, { status: 'archivé' })).rejects.toThrow();
  });
});

describe('the bound does not swallow absence', () => {
  it('an optional column accepts null, and still bounds a value', async () => {
    await expect(storage.create({ ...valid, note: undefined })).resolves.toBeTruthy();
    await expect(storage.create({ ...valid, note: 'ok' })).resolves.toBeTruthy();
    await expect(storage.create({ ...valid, note: 'too long' })).rejects.toThrow();
  });
});

describe('what is emitted', () => {
  it('names one constraint per bounded column, and none for the unbounded', () => {
    const ddl = new Table('posts', Post).createSQL(dialects.sqlite);

    expect(ddl).toContain('posts_status_check');
    expect(ddl).toContain('posts_title_check');
    expect(ddl).toContain('posts_score_check');
    // `createdAt` bounds nothing — a constraint that constrains nothing is noise.
    expect(ddl).not.toContain('posts_created_at_check');
  });

  it('leaves pattern and format to the façade — regex dialects diverge', () => {
    class WithPattern extends entity({
      id: primary(),
      slug: text({ pattern: '^[a-z-]+$' }),
    }) {}

    expect(new Table('slugs', WithPattern).createSQL(dialects.sqlite)).not.toContain(
      'check',
    );
  });

  it('holds an exclusive bound and a const like the inclusive ones', async () => {
    class Rating extends entity({
      id: primary(),
      stars: new Field({
        shape: { type: 'number', exclusiveMinimum: 0, exclusiveMaximum: 6 },
      }),
      kind: new Field({ shape: { type: 'string', const: 'review' } }),
    }) {}
    const rated = createSqliteSource({ path: ':memory:' });
    await rated.migrate({ entities: new Map([['rating', Rating]]) });
    const ratings: any = rated.storageFactory(Rating, 'rating');

    await expect(ratings.create({ stars: 3, kind: 'review' })).resolves.toBeTruthy();
    await expect(ratings.create({ stars: 0, kind: 'review' })).rejects.toThrow();
    await expect(ratings.create({ stars: 6, kind: 'review' })).rejects.toThrow();
    await expect(ratings.create({ stars: 3, kind: 'other' })).rejects.toThrow();
  });
});
