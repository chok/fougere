import { describe, it, expect } from 'vitest';
import {
  Card,
  entity,
  primary,
  text,
  number,
  bool,
  created,
  optional,
  many,
  ON_DELETE,
  ref,
  unique,
  indexed,
  type Entity,
} from '@fougere/schema';
import {
  MissingSchema,
  dialects,
  Table,
  Tables,
  type DialectName,
} from '../src/index.js';
import { ReferenceTargets } from '../src/table/ReferenceTargets.js';
import { SourceTables, type SourceView } from '@fougere/core';

// ─── Fixtures ──────────────────────────────────────

class Author extends entity({
  id: primary(),
  name: text({ min: 1 }),
  email: text(),
  posts: many((): Entity => Post),
}) {}

class Post extends entity({
  id: primary(),
  title: text({ min: 1 }),
  views: number({ integer: true }),
  score: number(),
  active: bool({ default: true }),
  note: optional(text()),
  createdAt: created(),
}) {}

class Category extends entity({
  id: primary(),
  name: text({ min: 1 }),
}) {}

class Product extends entity({
  id: primary(),
  categoryId: ref(Category),
  name: text({ min: 1 }),
}) {}

// A relation cycle, legal in the model (role.ts's relation thunk exists precisely
// so two entities can reference each other): Club → Captain → Club.
// The thunk defers the VALUE, not the TYPE: inferring `Club` would still require
// inferring `Captain`, which requires `Club`. `ref()` returns `Field<string>` whatever
// its target, so widening the annotation cuts the loop without losing anything —
// a cycle in the data is legal, a cycle in inference is not.
class Club extends entity({
  id: primary(),
  name: text({ min: 1 }),
  captainId: ref((): Entity => Captain),
}) {}

class Captain extends entity({
  id: primary(),
  name: text({ min: 1 }),
  clubId: ref(Club),
}) {}

const fakeApp = (entities: { name: string; entityClass: any }[]) =>
  new SourceTables([{ entities }]).view();

const ddl = (name: string, e: any, dialect: DialectName = 'sqlite') =>
  new Table(name, e).createSQL(dialects[dialect]);

// ─── Parity with the previous generator ────────────

describe('CREATE TABLE — sqlite parity', () => {
  it('creates the table with its columns', () => {
    const sql = ddl('authors', Author);
    expect(sql).toContain('create table if not exists "authors"');
    expect(sql).toContain('"id" text not null primary key');
    expect(sql).toContain('"name" text not null');
    expect(sql).toContain('"email" text not null');
  });

  it('maps number(integer) to integer, number to real', () => {
    const sql = ddl('posts', Post);
    expect(sql).toContain('"views" integer not null');
    expect(sql).toContain('"score" real not null');
  });

  it('maps bool to integer, carrying its default', () => {
    expect(ddl('posts', Post)).toContain('"active" integer default true not null');
  });

  it('leaves a nullable column without not null', () => {
    const sql = ddl('posts', Post);
    expect(sql).toMatch(/"note" text[,)]/);
  });

  it('names columns in snake_case', () => {
    const sql = ddl('posts', Post);
    expect(sql).toContain('"created_at"');
    expect(sql).not.toContain('createdAt');
  });

  it('drops a many relation', () => {
    expect(ddl('authors', Author)).not.toContain('"posts"');
  });
});

// ─── Dialects ──────────────────────────────────────

describe('CREATE TABLE — across dialects', () => {
  it('picks each engine type for the same entity', () => {
    expect(ddl('posts', Post, 'pg')).toContain('"score" double precision not null');
    expect(ddl('posts', Post, 'mysql')).toContain('`score` double not null');
    expect(ddl('posts', Post, 'mssql')).toContain('"score" float not null');
  });

  it('quotes identifiers the way each engine does', () => {
    expect(ddl('posts', Post, 'mysql')).toContain('`posts`');
    expect(ddl('posts', Post, 'pg')).toContain('"posts"');
  });

  it('narrows the key column where text is not indexable', () => {
    expect(ddl('posts', Post, 'mysql')).toContain(
      '`id` varchar(255) not null primary key',
    );
    expect(ddl('posts', Post, 'mssql')).toContain(
      '"id" nvarchar(255) not null primary key',
    );
    expect(ddl('posts', Post, 'pg')).toContain('"id" uuid not null primary key');
  });

  it('omits if not exists on SQL Server, which has no such clause', () => {
    expect(ddl('posts', Post, 'mssql')).toMatch(/^create table "posts"/);
    expect(ddl('posts', Post, 'pg')).toMatch(/^create table if not exists/);
  });
});

const statementsOf = (
  view: SourceView,
  {
    dialect = 'sqlite',
    tableName,
  }: { dialect?: DialectName; tableName?: (name: string) => string } = {},
) =>
  new MissingSchema(Tables.fromView(view, tableName).all, dialects[dialect]).statements();

const indexesOf = (table: Table, dialect: DialectName) =>
  table.indexes().map((index) => table.createIndexSQL(index, dialects[dialect]));

// ─── every table of a source ───────────────────────────────────

describe('every table of a source', () => {
  it('emits one statement per entity', () => {
    const statements = statementsOf(
      fakeApp([
        { name: 'author', entityClass: Author },
        { name: 'post', entityClass: Post },
      ]),
    );
    expect(statements).toHaveLength(2);
    expect(statements[0]).toContain('"authors"');
    expect(statements[1]).toContain('"posts"');
  });

  it('respects a custom tableName', () => {
    const [sql] = statementsOf(fakeApp([{ name: 'author', entityClass: Author }]), {
      tableName: (name) => `app_${name}`,
    });
    expect(sql).toContain('create table if not exists "app_author"');
  });

  it('targets the requested dialect', () => {
    const [sql] = statementsOf(fakeApp([{ name: 'post', entityClass: Post }]), {
      dialect: 'pg',
    });
    expect(sql).toContain('double precision');
  });
});

// ─── Foreign keys — inline, per dialect ────────────

describe('CREATE TABLE — foreign keys', () => {
  it('emits an inline reference for every dialect', () => {
    const table = new Table(
      'products',
      Product,
      new ReferenceTargets(undefined, new Map([[Category, 'categories']])),
    );
    for (const dialect of ['sqlite', 'pg', 'mysql', 'mssql'] as const) {
      const sql = table.createSQL(dialects[dialect]);
      expect(sql).toMatch(/references [`"]categories[`"] \([`"]id[`"]\)/);
    }
  });

  it('carries every action the field may declare', () => {
    for (const action of ON_DELETE) {
      class Owned extends entity({
        id: primary(),
        categoryId: ref(Category, { onDelete: action }),
      }) {}
      expect(new Table('products', Owned).createSQL(dialects.pg)).toContain(
        `on delete ${action}`,
      );
    }
  });

  // Not a gap: NO ACTION is what an engine does with a key it was told nothing about, and it
  // refuses a delete that would orphan a row — the same rule `restrict` states out loud.
  it('omits the constraint clause when nothing is declared', () => {
    const table = new Table('products', Product);
    expect(table.createSQL(dialects.pg)).not.toContain('on delete');
  });

  it('a self-reference stays inline — no ordering or deferral needed', () => {
    // Self-reference: same inference loop as Club/Captain, one entity instead of two.
    class Node extends entity({
      id: primary(),
      parentId: optional(ref((): Entity => Node)),
    }) {}
    const table = new Table('nodes', Node);
    expect(table.createSQL(dialects.pg)).toContain('references "nodes" ("id")');
  });

  it('leaves out a foreign key added later: the column without its inline FK', () => {
    const table = new Table(
      'products',
      Product,
      new ReferenceTargets(undefined, new Map([[Category, 'categories']])),
    );
    const sql = table.createSQL(dialects.pg, new Set(['category_id']));
    expect(sql).not.toContain('references');
  });
});

describe('a foreign key added later', () => {
  it('renders ALTER TABLE ADD CONSTRAINT, per dialect', () => {
    const table = new Table(
      'products',
      Product,
      new ReferenceTargets(undefined, new Map([[Category, 'categories']])),
    );
    const column = table.columns.find((c) => c.field === 'categoryId')!;
    expect(table.addReferenceSQL(column, dialects.pg)).toBe(
      'alter table "products" add constraint "products_category_id_fk" foreign key ("category_id") references "categories" ("id")',
    );
    expect(table.addReferenceSQL(column, dialects.mysql)).toContain(
      'add constraint `products_category_id_fk`',
    );
  });
});

// ─── every table of a source — FK ordering across engines ──────

describe('every table of a source — FK ordering', () => {
  const shopApp = (entities: { name: string; entityClass: any }[]) =>
    new SourceTables([{ entities }]).view();

  it('SQLite keeps declaration order — lazy FK resolution needs no sort', () => {
    // Declared in reverse dependency order: Product before its Category.
    const statements = statementsOf(
      shopApp([
        { name: 'product', entityClass: Product },
        { name: 'category', entityClass: Category },
      ]),
    );
    expect(statements).toHaveLength(2);
    expect(statements[0]).toContain('"products"');
    expect(statements[1]).toContain('"categories"');
  });

  it.each(['pg', 'mysql', 'mssql'] as const)(
    '%s reorders so the referenced table is created first',
    (dialect) => {
      const statements = statementsOf(
        shopApp([
          { name: 'product', entityClass: Product },
          { name: 'category', entityClass: Category },
        ]),
        { dialect },
      );
      expect(statements).toHaveLength(2);
      expect(statements[0]).toContain('categories');
      expect(statements[1]).toContain('products');
    },
  );

  it('a custom tableName resolver is honored for the FK target too — not re-derived', () => {
    const tableName = (name: string) => (name === 'category' ? 'categories' : `${name}s`);
    const statements = statementsOf(
      shopApp([
        { name: 'category', entityClass: Category },
        { name: 'product', entityClass: Product },
      ]),
      { tableName },
    );
    expect(statements[1]).toContain('references "categories" ("id")');
  });
});

describe('every table of a source — a relation cycle', () => {
  const clubApp = (entities: { name: string; entityClass: any }[]) =>
    new SourceTables([{ entities }]).view();

  it('SQLite inlines both FKs — no cycle-breaking needed', () => {
    const statements = statementsOf(
      clubApp([
        { name: 'club', entityClass: Club },
        { name: 'captain', entityClass: Captain },
      ]),
    );
    expect(statements).toHaveLength(2);
    expect(statements.join('\n')).toContain('references "captains"');
    expect(statements.join('\n')).toContain('references "clubs"');
  });

  it.each(['pg', 'mysql', 'mssql'] as const)(
    '%s defers one edge to ALTER TABLE ADD CONSTRAINT',
    (dialect) => {
      const statements = statementsOf(
        clubApp([
          { name: 'club', entityClass: Club },
          { name: 'captain', entityClass: Captain },
        ]),
        { dialect },
      );
      expect(statements).toHaveLength(3);
      // Exactly one of the two creates carries no inline FK — the deferred one.
      const creates = statements.slice(0, 2);
      expect(creates.filter((s) => s.includes('references'))).toHaveLength(1);
      // The third statement closes the loop.
      expect(statements[2]).toMatch(/alter table .* add constraint .* foreign key/);
    },
  );
});

// ─── Language independence ─────────────────────────

describe('a card is enough', () => {
  // The very card the Rust frond serves on rpc.discover — no TS entity exists.
  const card = {
    title: 'sensor',
    type: 'object' as const,
    properties: {
      id: { type: 'string', format: 'uuid', 'x-fougere': { role: { primary: true } } },
      label: { type: 'string', minLength: 2, maxLength: 40 },
      celsius: { type: 'number', minimum: -80, maximum: 80 },
      recordedAt: {
        type: 'string',
        format: 'date-time',
        'x-fougere': { lifecycle: { create: 'now' } },
      },
    },
    required: ['label', 'celsius'],
    'x-fougere-version': 1 as const,
    'x-fougere-vendor': 'fougere' as const,
  };

  it('generates DDL from a foreign schema, with no entity class', () => {
    const Sensor = Card.fromDescriptor(card as any).toSchema();
    expect(ddl('sensors', Sensor, 'pg')).toContain('"celsius" double precision not null');
    expect(ddl('sensors', Sensor, 'mssql')).toContain(
      '"id" nvarchar(255) not null primary key',
    );
    expect(ddl('sensors', Sensor, 'sqlite')).toContain('"recorded_at" text not null');
  });
});

// ─── unique / index — the axis the storage realizes ──

describe('unique and index reach the DDL', () => {
  class Account extends entity({
    id: primary(),
    email: unique(text()),
    city: indexed(optional(text())),
    bio: optional(text()),
  }) {}

  const table = new Table('accounts', Account);

  it('holds a unique by one index and nothing else, on every dialect', () => {
    for (const dialect of ['sqlite', 'pg', 'mysql', 'mssql'] as const) {
      expect(table.createSQL(dialects[dialect])).not.toMatch(/unique/i);
      expect(
        indexesOf(table, dialect).filter((statement) => /unique/i.test(statement)),
      ).toEqual([
        expect.stringMatching(/create unique index .*accounts_email_unique.*email/i),
      ]);
    }
  });

  it('emits the index as its own statement, never inside CREATE TABLE', () => {
    expect(table.createSQL(dialects.sqlite)).not.toMatch(/create index/i);
    expect(indexesOf(table, 'sqlite')).toEqual([
      expect.stringMatching(
        /create unique index if not exists "accounts_email_unique" on "accounts" \("email"\)/i,
      ),
      expect.stringMatching(
        /create index if not exists "accounts_city_idx" on "accounts" \("city"\)/i,
      ),
    ]);
  });

  /**
   * A group is not its members indexed apart: an index on `(a, b)` serves a filter on `a`
   * alone and never on `b` alone, so the ORDER is part of the declaration.
   */
  it('emits a composite index, in the order the entity stated', () => {
    class Post extends entity(
      {
        id: primary(),
        authorId: text(),
        status: text(),
        seen: number({ integer: true }),
      },
      { index: [['authorId', 'status'], ['seen']] },
    ) {}

    const posts = new Table('posts', Post);

    expect(posts.indexGroups).toEqual([['author_id', 'status']]);
    expect(indexesOf(posts, 'pg')).toEqual([
      expect.stringMatching(
        /create index if not exists "posts_seen_idx" on "posts" \("seen"\)/i,
      ),
      expect.stringMatching(
        /create index if not exists "posts_author_id_status_idx" on "posts" \("author_id", "status"\)/i,
      ),
    ]);

    // A member of a group is keyed too, so MySQL bounds it like any indexed column.
    expect(posts.createSQL(dialects.mysql)).toMatch(/`author_id` varchar\(255\)/);
  });

  /**
   * MySQL and SQL Server refuse an unbounded TEXT column in an index — which is what
   * `isKeyed` exists to answer. It used to answer for the primary key alone, because no
   * vocabulary word could produce anything else to answer for.
   */
  it('bounds an indexed text column where the engine demands it', () => {
    expect(table.createSQL(dialects.mysql)).toMatch(/`email` varchar\(255\)/);
    expect(table.createSQL(dialects.mysql)).toMatch(/`city` varchar\(255\)/);
    // Untouched: nothing indexes `bio`, so it keeps the unbounded type.
    expect(table.createSQL(dialects.mysql)).toMatch(/`bio` text/);
  });

  it('says nothing for a primary key — it is already unique and already indexed', () => {
    class Plain extends entity({ id: primary(), name: text() }) {}
    const sql = new Table('plains', Plain).createSQL(dialects.sqlite);
    expect(sql).toMatch(/"id" text not null primary key/i);
    expect(sql).not.toMatch(/unique/i);
  });

  it('ships the indexes after the tables', () => {
    const app = { entities: new Map([['account', Account]]) };
    const statements = statementsOf(app as never);
    expect(statements[0]).toMatch(/create table/i);
    expect(statements.at(-1)).toMatch(/create index/i);
  });
});
