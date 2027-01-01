/**
 * A frozen step, realised against real tables.
 *
 * `delta()` is additive because a rename is undetectable from two states. A step is the
 * other case: a human declared the rename at `fougere freeze`, so the intention exists
 * and the data can follow it instead of being dropped and re-added.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import BetterSqlite from 'better-sqlite3';
import { Kysely, SqliteDialect, sql } from 'kysely';
import {
  Bundle,
  entity,
  primary,
  text,
  number,
  optional,
  unique,
  type Fields,
  type SetDiffOptions,
} from '@fougere/schema';
import { Database } from '../src/database/Database.js';
import { dialects } from '../src/dialect/dialects.js';
import { DatabaseSchema } from '../src/schema/DatabaseSchema.js';
import { StepChain } from '../src/migration/StepChain.js';
import { SourceTables } from '@fougere/core';

const bundle = (fields: Fields) =>
  Bundle.fromSchemas({ post: class extends entity(fields) {} });
const between = (before: Fields, after: Fields, options: SetDiffOptions = {}) =>
  bundle(before).diff(bundle(after), options);

/** The app as it stands today — what the tables are built from. */
const appOf = (fields: Fields) => ({
  entities: new Map([['post', class extends entity(fields) {}]]),
});

/** A `posts` table holding these columns. */
const liveOf = (...columns: string[]) =>
  new DatabaseSchema(
    new Map([
      [
        'posts',
        new Map(columns.map((name) => [name, { type: 'text', nullable: false }])),
      ],
    ]),
  );

const V1 = { id: primary(), title: text(), body: text() };

let db: Kysely<any>;
let database: Database;

beforeEach(async () => {
  db = new Kysely<any>({
    dialect: new SqliteDialect({ database: new BetterSqlite(':memory:') }),
  });
  database = new Database(db, dialects.sqlite);
  await database.migrate(appOf(V1));
  await db
    .insertInto('posts')
    .values({ id: '1', title: 'Hello', body: 'the text' })
    .execute();
});

describe('a rename carries the data', () => {
  it('renames the column instead of dropping and re-adding it', async () => {
    const current = { id: primary(), title: text(), content: text() };
    const step = between(V1, current, { renamed: { post: { body: 'content' } } });
    const plan = database.plan(step, appOf(current));

    expect(plan.refusals).toEqual([]);
    expect(plan.changes).toEqual([
      { kind: 'renameColumn', table: 'posts', from: 'body', to: 'content' },
    ]);

    await database.apply(plan);

    // The whole point: the row that was there still holds what it held.
    const row = await db.selectFrom('posts').selectAll().executeTakeFirst();
    expect(row).toMatchObject({ id: '1', content: 'the text' });
  });

  it('snake_cases both ends — a field is not a column', async () => {
    const before = { id: primary(), publishedAt: text() };
    const after = { id: primary(), releasedAt: text() };
    const step = between(before, after, {
      renamed: { post: { publishedAt: 'releasedAt' } },
    });

    expect(database.plan(step, appOf(after)).changes).toEqual([
      { kind: 'renameColumn', table: 'posts', from: 'published_at', to: 'released_at' },
    ]);
  });
});

describe('a removal is realised, and only from a step', () => {
  it('drops the column the step says left', async () => {
    const current = { id: primary(), title: text() };
    const step = between(V1, current);
    const plan = database.plan(step, appOf(current));

    await database.apply(plan);

    const row = (await db.selectFrom('posts').selectAll().executeTakeFirst()) as Record<
      string,
      unknown
    >;
    expect('body' in row).toBe(false);
    expect(row.title).toBe('Hello');
  });

  it('keeps a column another frond still declares on the same table', async () => {
    const named = <T extends abstract new (...args: never[]) => unknown>(ctor: T): T =>
      Object.defineProperty(ctor, 'name', { value: 'Post' });
    const current = { id: primary(), title: text() };
    const fronds = [
      {
        name: 'blog',
        entities: [
          { name: 'post', entityClass: named(class extends entity(current) {}) },
        ],
      },
      {
        name: 'archive',
        entities: [
          {
            name: 'post',
            entityClass: named(class extends entity({ id: primary(), body: text() }) {}),
          },
        ],
      },
    ];
    const plan = database.plan(between(V1, current), new SourceTables(fronds).view());

    await database.apply(plan);

    expect(plan.changes).toEqual([]);
    expect(plan.keptColumns).toEqual([{ table: 'posts', column: 'body' }]);
    expect(await db.selectFrom('posts').selectAll().executeTakeFirst()).toEqual({
      id: '1',
      title: 'Hello',
      body: 'the text',
    });
  });
});

describe('what it will not decide alone', () => {
  it('refuses a required field with no default — existing rows have nothing to hold', () => {
    // Measured on the way here: `addColumn` applies NOT NULL only when a default exists,
    // so this used to land as a nullable column while the entity called it required.
    const current = { ...V1, authorId: text() };
    const step = between(V1, current);
    const plan = database.plan(step, appOf(current));

    expect(plan.changes).toEqual([]);
    expect(plan.refusals).toEqual([
      { entity: 'post', field: 'authorId', reason: expect.stringContaining('default') },
    ]);
  });

  it('says nothing when the new field declares one', () => {
    const current = { ...V1, authorId: text({ default: 'unknown' }) };
    const step = between(V1, current);

    expect(database.plan(step, appOf(current)).refusals).toEqual([]);
  });

  it('lets an added OPTIONAL field through — the additive pass covers it', () => {
    const current = { ...V1, slug: optional(text()) };
    const step = between(V1, current);
    const plan = database.plan(step, appOf(current));

    expect(plan).toMatchObject({ changes: [], refusals: [], keptColumns: [] });
  });

  it('refuses a type change rather than inventing a conversion', () => {
    const current = { id: primary(), title: text(), body: number() };
    const step = between(V1, current);

    expect(database.plan(step, appOf(current)).refusals[0]).toMatchObject({
      field: 'body',
      reason: expect.stringContaining('no conversion is derivable'),
    });
  });

  it('reports every refusal in one run, not the first', () => {
    const current = { id: primary(), title: number(), body: text(), authorId: text() };
    const step = between(V1, current);

    expect(database.plan(step, appOf(current)).refusals).toHaveLength(2);
  });

  it('runs nothing at all when anything is refused', async () => {
    // Half a rename is worse than none: the plan is read whole or not at all.
    const current = { id: primary(), title: text(), content: number() };
    const step = between(V1, current, { renamed: { post: { body: 'content' } } });
    const plan = database.plan(step, appOf(current));

    await expect(database.apply(plan)).rejects.toThrow(/cannot run as it is/);

    // …and the column it would have renamed is untouched.
    const row = (await db.selectFrom('posts').selectAll().executeTakeFirst()) as Record<
      string,
      unknown
    >;
    expect(row.body).toBe('the text');
  });
});

describe('the statement itself', () => {
  it('is one per change', () => {
    const changes = [
      { kind: 'renamed', from: 'body', to: 'content', field: {} },
      { kind: 'removed', field: 'title' },
    ];
    const step = {
      entities: { post: { changes, ambiguous: [] } },
      entitiesAdded: [],
      entitiesRemoved: [],
    } as never;

    expect(
      database.plan(step, appOf({ id: primary(), content: text() })).statements(),
    ).toEqual([
      'alter table "posts" rename column "body" to "content"',
      'alter table "posts" drop column "title"',
    ]);
  });
});

describe('replaying a step changes nothing', () => {
  it('skips what the columns show has already happened', async () => {
    const current = { id: primary(), title: text(), content: text() };
    const step = between(V1, current, { renamed: { post: { body: 'content' } } });
    const view = appOf(current);

    await database.apply(database.plan(step, view));

    // Same step, second run. Idempotence by OBSERVATION: the plan reads the live columns
    // rather than a ledger of what it believes it did.
    const again = database.plan(step, view, await database.readSchema());
    expect(again.changes).toEqual([]);
    expect(await database.apply(again)).toEqual([]);

    const row = await db.selectFrom('posts').selectAll().executeTakeFirst();
    expect(row).toMatchObject({ content: 'the text' });
  });

  it('still proposes the half that has not run', async () => {
    const current = { id: primary(), content: text() };
    const step = between(V1, current, { renamed: { post: { body: 'content' } } });

    // Rename by hand, leave the drop undone — the state a run interrupted halfway leaves.
    await sql.raw('alter table "posts" rename column "body" to "content"').execute(db);

    expect(
      database.plan(step, appOf(current), await database.readSchema()).changes,
    ).toEqual([{ kind: 'dropColumn', table: 'posts', column: 'title' }]);
  });
});

describe('a chain composes before it is planned', () => {
  const chain = (...pairs: [string, string][]) => {
    let was = V1 as Fields;

    return pairs.map(([from, to]) => {
      const now = Object.fromEntries(
        Object.entries(was).map(([key, f]) => [key === from ? to : key, f]),
      ) as Fields;
      const step = between(was, now, { renamed: { post: { [from]: to } } });
      was = now;

      return step;
    });
  };

  it('follows a field renamed twice to the name it ends on', () => {
    const steps = new StepChain(
      chain(['body', 'content'], ['content', 'richText']),
    ).collapse();
    const current = { id: primary(), title: text(), richText: text() };

    expect(database.plan(steps, appOf(current)).changes).toEqual([
      { kind: 'renameColumn', table: 'posts', from: 'body', to: 'rich_text' },
    ]);
  });

  it('proposes nothing once the database ends on that name', () => {
    const steps = new StepChain(
      chain(['body', 'content'], ['content', 'richText']),
    ).collapse();
    const current = { id: primary(), title: text(), richText: text() };
    const live = liveOf('id', 'title', 'rich_text');

    expect(database.plan(steps, appOf(current), live).changes).toEqual([]);
  });

  it('cancels a rename that comes back to the name it left', () => {
    const steps = new StepChain(
      chain(['body', 'content'], ['content', 'body']),
    ).collapse();
    const live = liveOf('id', 'title', 'body');

    expect(database.plan(steps, appOf(V1), live).changes).toEqual([]);
  });

  it('drops the column under the name the tables hold it by', () => {
    const [renaming] = chain(['body', 'content']);
    const gone = between(
      { id: primary(), title: text(), content: text() },
      { id: primary(), title: text() },
    );

    const plan = database.plan(
      new StepChain([renaming!, gone]).collapse(),
      appOf({ id: primary(), title: text() }),
    );
    expect(plan.changes).toEqual([
      { kind: 'dropColumn', table: 'posts', column: 'body' },
    ]);
  });
});

describe('a name used again by a new field', () => {
  it('renames once, and leaves the new column alone afterwards', async () => {
    const current = {
      id: primary(),
      headline: text(),
      body: text(),
      title: optional(text()),
    };
    const step = between(V1, current, { renamed: { post: { title: 'headline' } } });

    expect(
      await database.apply(
        database.plan(step, appOf(current), await database.readSchema()),
      ),
    ).toHaveLength(1);
    await database.migrate(appOf(current));

    expect(
      database.plan(step, appOf(current), await database.readSchema()).changes,
    ).toEqual([]);
    expect(await db.selectFrom('posts').selectAll().executeTakeFirst()).toMatchObject({
      headline: 'Hello',
      title: null,
    });
  });
});

describe('a field that becomes unique', () => {
  const V2 = { ...V1, title: unique(text()) };

  it('is no obstacle to a step: the index comes with what the database lacks', () => {
    expect(database.plan(between(V1, V2), appOf(V2)).refusals).toEqual([]);
  });

  it('is no obstacle with another field either', () => {
    const grouped = Bundle.fromSchemas({
      post: class extends entity(V1, { unique: [['title', 'body']] }) {},
    });

    expect(database.plan(bundle(V1).diff(grouped), appOf(V1)).refusals).toEqual([]);
  });

  it('is refused the other way, since nothing here drops an index', () => {
    expect(database.plan(between(V2, V1), appOf(V1)).refusals).toMatchObject([
      {
        entity: 'post',
        field: 'title',
        reason: expect.stringContaining('no longer unique'),
      },
    ]);
  });
});
