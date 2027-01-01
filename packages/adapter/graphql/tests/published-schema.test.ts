/** What an app publishes and answers over GraphQL, asked of a booted app. */
import { describe, expect, it } from 'vitest';
import {
  bool,
  Boundaries,
  created,
  date,
  entity,
  Field,
  json,
  list,
  many,
  nullable,
  number,
  oneOf,
  optional,
  primary,
  ref,
  text,
  Update,
  Primary,
  type SchemaView,
} from '@fougere/schema';
import { Crud, createApp, crud, frond, storageOver, type Values } from '@fougere/core';
import { executeOn, schemaOf } from '../src/index.js';

const memory = () =>
  storageOver(() => {
    const rows = new Map<string, Values>();

    return {
      client: rows,
      get: async (key) => rows.get(key),
      has: async (key) => rows.has(key),
      set: async (key, values) => void rows.set(key, values),
      delete: async (key) => rows.delete(key),
      all: async () => [...rows.values()],
    };
  });

const boot = (...fronds: unknown[]) =>
  createApp({ fronds, storageFactory: memory(), protocols: { graphql: {} } } as never);
type App = Awaited<ReturnType<typeof boot>>;
const ask = async (app: App, query: string) =>
  JSON.parse(JSON.stringify(await executeOn(app, { query })));
const rootField = (app: App, name: string) => {
  const schema = schemaOf(app);

  return (
    schema.getMutationType()?.getFields()[name] ??
    schema.getQueryType()!.getFields()[name]!
  );
};
const argument = (app: App, name: string, of: string) =>
  String(rootField(app, name).args.find((one) => one.name === of)?.type);
const named = <C>(ctor: C, name: string): C =>
  Object.defineProperty(ctor as object, 'name', { value: name }) as C;

describe('a relation', () => {
  it('reads its own frond when two fronds declare the target under one name', async () => {
    const press = (name: string) => {
      class Author extends entity({ id: primary(), name: text() }) {}
      class Article extends entity({ id: primary(), authorId: ref(Author) }) {}
      class AuthorHandler {
        async list() {
          return [{ id: '1', name: `of ${name}` }];
        }
      }
      class ArticleHandler {
        async list() {
          return [{ id: 'a', authorId: '1' }];
        }
      }
      const listOf = (view: SchemaView) => ({ list: { params: {}, output: [view] } });

      return frond(name, {
        entities: [Author, Article],
        handlers: [
          {
            ctor: named(AuthorHandler, `${name}AuthorHandler`),
            address: `${name}Author`,
            operations: listOf(Author),
          },
          {
            ctor: named(ArticleHandler, `${name}ArticleHandler`),
            address: `${name}Article`,
            operations: listOf(Article),
          },
        ] as never,
      });
    };
    await using app = await boot(press('blog'), press('shop'));

    expect(
      await ask(
        app,
        '{ blogArticles { author { name } } shopArticles { author { name } } }',
      ),
    ).toEqual({
      data: {
        blogArticles: [{ author: { name: 'of blog' } }],
        shopArticles: [{ author: { name: 'of shop' } }],
      },
    });
  });

  it('finds the children of an entity whose key is not called `id`', async () => {
    class Tag extends entity({
      code: primary(),
      label: text(),
      notes: many((): any => Note),
    }) {}
    class Note extends entity({
      id: primary(),
      body: text(),
      tagId: ref((): any => Tag),
    }) {}
    class TagHandler extends Crud<Tag> {}
    class NoteHandler extends Crud<Note> {}
    await using app = await boot(
      frond('blog', {
        entities: [Tag, Note],
        handlers: [crud(TagHandler, Tag), crud(NoteHandler, Note)],
      }),
    );
    const { data } = await ask(
      app,
      'mutation { createTag(input: { label: "x" }) { code } }',
    );
    await ask(
      app,
      `mutation { createNote(input: { body: "n", tagId: "${data.createTag.code}" }) { id } }`,
    );

    expect(await ask(app, '{ tags { items { notes { body } } } }')).toEqual({
      data: { tags: { items: [{ notes: [{ body: 'n' }] }] } },
    });
  });
});

describe('a date inside a value', () => {
  it('is written as one at the top level is', async () => {
    class Line extends entity({ id: primary(), at: date() }) {}
    class Cart extends entity({
      id: primary(),
      line: json(Line),
      lines: list(json(Line)),
      days: list(date()),
    }) {}
    const at = new Date(0);
    class CartHandler {
      async read() {
        return { id: '1', line: { id: 'l', at }, lines: [{ id: 'l', at }], days: [at] };
      }
    }
    await using app = await boot(
      frond('shop', {
        entities: [Cart],
        handlers: [
          { ctor: CartHandler, operations: { read: { params: {}, output: Cart } } },
        ] as never,
      }),
    );

    expect(
      (await ask(app, '{ read { line { at } lines { at } days } }')).data.read,
    ).toEqual({
      line: { at: '1970-01-01T00:00:00.000Z' },
      lines: [{ at: '1970-01-01T00:00:00.000Z' }],
      days: ['1970-01-01T00:00:00.000Z'],
    });
  });
});

describe('a field of an answer', () => {
  it('may be null only where the entity admits it, or where the view is partial', async () => {
    class Post extends entity({
      id: primary(),
      title: text(),
      rank: number(),
      isPinned: bool(),
      status: oneOf('draft', 'live'),
      at: date(),
      subtitle: optional(text()),
    }) {}
    class PostDraft extends Post.partial() {}
    class PostHandler {
      async read() {
        return null;
      }
      async preview() {
        return null;
      }
    }
    const operations = {
      read: { params: {}, output: Post },
      preview: { params: {}, output: PostDraft },
    };
    await using app = await boot(
      frond('blog', {
        entities: [Post],
        handlers: [{ ctor: PostHandler, operations }] as never,
      }),
    );
    const typesOf = (name: string) =>
      Object.fromEntries(
        Object.entries((schemaOf(app).getType(name) as any).getFields()).map(
          ([field, { type }]: any) => [field, String(type)],
        ),
      );

    expect(typesOf('BlogPost')).toEqual({
      id: 'String!',
      title: 'String!',
      rank: 'Float!',
      isPinned: 'Boolean!',
      status: 'BlogPostStatus!',
      at: 'String!',
      subtitle: 'String',
    });
    expect(typesOf('BlogPostPreview')).toMatchObject({
      id: 'String',
      title: 'String',
      at: 'String',
    });
  });
});

describe('what a value holds', () => {
  it('is a list where it is one, and JSON where it has no type of its own', async () => {
    class Line extends entity({ id: primary(), tags: list(text()), extra: json() }) {}
    class Cart extends entity({ id: primary(), line: json(Line) }) {}
    class CartHandler {
      async read() {
        return { id: '1', line: { id: 'l', tags: ['a', 'b'], extra: { deep: 1 } } };
      }
    }
    await using app = await boot(
      frond('shop', {
        entities: [Cart],
        handlers: [
          { ctor: CartHandler, operations: { read: { params: {}, output: Cart } } },
        ] as never,
      }),
    );

    expect((await ask(app, '{ read { line { tags extra } } }')).data).toEqual({
      read: { line: { tags: ['a', 'b'], extra: '{"deep":1}' } },
    });
  });
});

describe('a value its field encodes', () => {
  it('is encoded once, alone or in a list', async () => {
    Boundaries.encoders.register('cents', (value) =>
      Array.isArray(value) ? value.map((one) => one * 100) : (value as number) * 100,
    );
    const boundary = { out: { encode: 'cents' } };
    class Cart extends entity({
      id: primary(),
      total: new Field<number>({ shape: { type: 'number' }, boundary }),
      prices: new Field<number[]>({
        shape: { type: 'array', items: { type: 'number' } },
        boundary,
      }),
    }) {}
    class CartHandler {
      async read() {
        return { id: '1', total: 3, prices: [1, 2] };
      }
    }
    await using app = await boot(
      frond('shop', {
        entities: [Cart],
        handlers: [
          { ctor: CartHandler, operations: { read: { params: {}, output: Cart } } },
        ] as never,
      }),
    );

    expect((await ask(app, '{ read { total prices } }')).data.read).toEqual({
      total: 300,
      prices: [100, 200],
    });
  });
});

describe('a page', () => {
  class Post extends entity({ id: primary(), title: text(), body: text() }) {}
  class PostCard extends Post.pick('id', 'title') {}
  const search = { params: {}, output: { of: 'Page', args: [PostCard] } };
  const found = { items: [{ id: '1', title: 't' }] };

  it('holds the rows its operation answers, whatever `list` answers beside it', async () => {
    class PostHandler extends Crud<Post> {
      async search() {
        return found;
      }
    }
    const { operations, ...handler } = crud(PostHandler, Post) as unknown as {
      operations: Record<string, unknown>;
    };
    await using app = await boot(
      frond('blog', {
        entities: [Post],
        handlers: [{ ...handler, operations: { ...operations, search } }] as never,
      }),
    );

    expect(String(rootField(app, 'search').type)).toBe('BlogPostSearchList!');
    expect(String(rootField(app, 'posts').type)).toBe('BlogPostList!');
    expect((await ask(app, '{ search { items { title } } }')).data).toEqual({
      search: { items: [{ title: 't' }] },
    });
  });

  it('is served by a handler with no `list`', async () => {
    class PostHandler {
      async search() {
        return found;
      }
    }
    await using app = await boot(
      frond('blog', {
        entities: [Post],
        handlers: [{ ctor: PostHandler, operations: { search } }] as never,
      }),
    );

    expect((await ask(app, '{ search { items { title } } }')).data).toEqual({
      search: { items: [{ title: 't' }] },
    });
  });
});

describe('what an operation takes', () => {
  class Post extends entity({
    id: primary(),
    title: text(),
    body: text(),
    rank: number({ integer: true }),
  }) {}
  class PostHandler {
    async double(price: number) {
      return price * 2;
    }
    async count(ids: string[]) {
      return ids.length;
    }
    async rankAt(rank: number) {
      return rank;
    }
    async amend(_id: string, input: object) {
      return Object.keys(input).join();
    }
    async replace(input: object) {
      return Object.keys(input).join();
    }
  }
  const operations = {
    double: { params: { price: 'number' }, output: 'number' },
    count: { params: { ids: ['string'] }, output: 'number' },
    rankAt: { params: { rank: [Post, 'rank'] }, output: 'number' },
    amend: { params: { id: Primary(Post), input: Update(Post) }, output: 'string' },
    replace: { params: { input: Post }, output: 'string' },
  };
  const app = () =>
    boot(
      frond('blog', {
        entities: [Post],
        handlers: [{ ctor: PostHandler, operations }] as never,
      }),
    );

  it('reads a number as one, and an integer only where the field is', async () => {
    await using served = await app();

    expect(argument(served, 'double', 'price')).toBe('Float!');
    expect(argument(served, 'rankAt', 'rank')).toBe('Int!');
    expect(await ask(served, 'mutation { double(price: 1.5) }')).toEqual({
      data: { double: 3 },
    });
  });

  it('takes a list as a list', async () => {
    await using served = await app();

    expect(argument(served, 'count', 'ids')).toBe('[String!]!');
    expect(await ask(served, '{ count(ids: ["a", "b"]) }')).toEqual({
      data: { count: 2 },
    });
  });

  it('asks of a change only what is changed, whatever its operation is called', async () => {
    await using served = await app();
    const typeOf = (input: string, field: string) =>
      String((schemaOf(served).getType(input) as any).getFields()[field].type);

    expect(typeOf('AmendBlogPostInput', 'title')).toBe('String');
    expect(typeOf('ReplaceBlogPostInput', 'title')).toBe('String!');
    expect(
      Object.keys((schemaOf(served).getType('AmendBlogPostInput') as any).getFields()),
    ).toEqual(['body', 'rank', 'title']);
    expect(
      await ask(served, 'mutation { amend(id: "1", input: { title: "t" }) }'),
    ).toEqual({ data: { amend: 'title' } });
  });
});

describe('an input a caller fills', () => {
  class Page extends entity({
    id: primary(),
    title: text(),
    subtitle: nullable(text()),
    at: created(),
  }) {}
  class PageHandler {
    async submit(input: unknown) {
      return input;
    }
  }
  const page = () =>
    boot(
      frond('blog', {
        entities: [Page],
        handlers: [
          {
            ctor: PageHandler,
            address: 'page',
            operations: { submit: { params: { input: Page }, output: Page } },
          },
        ] as never,
      }),
    );

  it('has no field the server fills', async () => {
    await using app = await page();
    const input = rootField(app, 'submit').args[0]!.type as any;

    expect(Object.keys((input.ofType ?? input).getFields())).toEqual(
      expect.not.arrayContaining(['at']),
    );
  });

  it('may leave blank a field that takes null', async () => {
    await using app = await page();

    expect(
      await ask(app, 'mutation { submit(input: { title: "Hi" }) { title subtitle } }'),
    ).toEqual({ data: { submit: { title: 'Hi', subtitle: null } } });
  });
});
