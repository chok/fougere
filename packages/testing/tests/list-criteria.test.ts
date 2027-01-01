/** What a list offers to filter by, in GraphQL and in the OpenAPI document, is what its rows are kept with. */
import { describe, expect, it, vi } from 'vitest';
import {
  Field,
  Schema,
  entity,
  json,
  number,
  oneOf,
  primary,
  readOnly,
  text,
  writeOnly,
} from '@fougere/schema';
import {
  Crud,
  ListOptions,
  ListQuery,
  createApp,
  crud,
  frond,
  type App,
} from '@fougere/core';
import { createMemorySource } from '@fougere/adapter-memory';
import { openApiOf } from '@fougere/adapter-rest';
import '@fougere/adapter-graphql';
import { answered } from './web.js';

class Post extends entity({
  id: primary(),
  title: text(),
  status: readOnly(oneOf('draft', 'published', { default: 'draft' })),
}) {}
class PostHandler extends Crud<Post> {}
const received: (Record<string, unknown> | undefined)[] = [];
class FeedHandler {
  async list(options?: Record<string, unknown>): Promise<unknown> {
    received.push(options);

    return [];
  }
}

const options = { type: ListOptions, optional: true } as const;
const held = Schema.fromFields({
  fields: {
    posts: new Field(
      { shape: { type: 'array', items: json(Post).shape } } as never,
      'posts',
    ),
    total: number(),
  },
});
const card = Post.pick('id', 'status').extend({ shout: text() });

const boot = (output: unknown, entities: unknown[] = [Post], more: unknown[] = []) =>
  createApp({
    fronds: [
      frond('blog', {
        entities,
        handlers: [
          { ctor: FeedHandler, operations: { list: { params: { options }, output } } },
          crud(PostHandler, Post),
          ...more,
        ],
      } as never),
    ],
    ...createMemorySource(),
    protocols: { rest: {}, graphql: {} },
  } as never) as Promise<App>;

const argumentsOf = async (app: App, field: string) => {
  const query =
    '{ __type(name: "Query") { fields { name args { name type { name } } } } }';
  const { data } = (await answered(app, 'POST', '/graphql', { body: { query } }))!
    .body as any;

  return Object.fromEntries(
    data.__type.fields
      .find((one: any) => one.name === field)
      .args.map((one: any) => [one.name, one.type.name]),
  );
};

const fieldsOf = async (app: App, type: string) => {
  const query = `{ __type(name: "${type}") { inputFields { name type { name } } fields { name type { name ofType { name } } } } }`;
  const { data } = (await answered(app, 'POST', '/graphql', { body: { query } }))!
    .body as any;

  return Object.fromEntries(
    (data.__type.inputFields ?? data.__type.fields).map((one: any) => [
      one.name,
      one.type.name ?? one.type.ofType.name,
    ]),
  );
};

describe('what a list is filtered by', () => {
  it('leaves out what a view adds and what an answer says beside its rows', () => {
    expect(Object.keys(new ListQuery(card).criteria).sort()).toEqual(['id', 'status']);
    expect(Object.keys(new ListQuery(held as never).criteria).sort()).toEqual([
      'id',
      'status',
      'title',
    ]);
  });

  it('keeps the fields an anchored entity adds, with the enum of its type', async () => {
    class Full extends Post.pick('id', 'status').extend({ shout: text() }).anchor() {}
    class FullHandler extends Crud<Full> {}
    await using app = await boot(
      [Post],
      [Post, Full],
      [crud(FullHandler, Full as never)],
    );

    expect(await argumentsOf(app, 'fulls')).toEqual({
      id: 'String',
      status: 'BlogFullStatus',
      shout: 'String',
      pagination: 'Pagination',
    });
  });

  it('answers nothing about a field the rows hide, even when a view states its name again', async () => {
    class Card extends entity({ id: primary(), pin: writeOnly(text()) }) {}
    const masked = Card.pick('id').extend({ pin: text() });
    await using app = await boot([masked], [Post, Card]);
    await answered(app, 'GET', '/api/blog/feeds?pin=1234&id=a');

    expect(Object.keys(new ListQuery(masked).criteria)).toEqual(['id']);
    expect(received.at(-1)!.where).toEqual({ id: 'a' });
  });

  it('boots on an answer holding rows with a field the server writes', async () => {
    await using app = await boot(held);

    expect(Object.keys(await argumentsOf(app, 'feeds')).sort()).toEqual([
      'id',
      'pagination',
      'status',
      'title',
    ]);
  });

  it('leaves the enum of the entity alone when a view narrows the field', async () => {
    await using app = await boot([
      Post.pick('id').extend({ status: oneOf('published') }),
    ]);

    expect((await fieldsOf(app, 'BlogPost')).status).toBe('BlogPostStatus');
    expect((await argumentsOf(app, 'posts')).status).toBe('BlogPostStatus');
  });

  it('gives an argument to the parameter of the method, and never mixes a field with how the list is paged', async () => {
    class Bookmark extends entity({
      id: primary(),
      book: text(),
      page: number({ integer: true }),
    }) {}
    class BookmarkHandler extends Crud<Bookmark> {}
    class ShelfHandler {
      async findBy(book: string): Promise<unknown> {
        return [{ id: book, book, page: 1 }];
      }
    }
    await using app = await boot(
      [Post],
      [Post, Bookmark],
      [
        crud(BookmarkHandler, Bookmark),
        {
          ctor: ShelfHandler,
          operations: {
            findBy: { params: { book: 'string', options }, output: [Bookmark] },
          },
        },
      ],
    );
    const marks = app.storageFor('bookmark')!;
    for (const [id, page] of [
      ['a', 3],
      ['b', 4],
      ['c', 3],
    ] as const)
      await marks.create({ id, book: 'Dune', page });
    const asked = async (query: string) =>
      (await answered(app, 'POST', '/graphql', { body: { query } }))!.body as any;

    expect(
      (await asked('{ bookmarks(page: 3) { items { id } } }')).data.bookmarks.items,
    ).toEqual([{ id: 'a' }, { id: 'c' }]);
    expect(
      (
        await asked(
          '{ bookmarks(page: 3, pagination: { page: 2, limit: 1, orderBy: null }) { items { id } } }',
        )
      ).data.bookmarks.items,
    ).toEqual([{ id: 'c' }]);
    expect(await argumentsOf(app, 'findBy')).toEqual({
      book: null,
      id: 'String',
      page: 'Int',
      pagination: 'Pagination',
    });
    expect((await asked('{ findBy(book: "Dune") { id } }')).data.findBy).toEqual([
      { id: 'Dune' },
    ]);
  });

  it('says at boot that a field named `pagination` filters no list over GraphQL', async () => {
    class Print extends entity({ id: primary(), pagination: text() }) {}
    class PrintHandler extends Crud<Print> {}
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await using app = await boot([Post], [Post, Print], [crud(PrintHandler, Print)]);
    const said = warned.mock.calls.flat().join(' ');
    warned.mockRestore();

    expect(said).toContain("'prints' cannot be filtered by the field `pagination`");
    expect((await argumentsOf(app, 'prints')).pagination).toBe('Pagination');
  });

  it('names each parameter of the OpenAPI document once', async () => {
    class SearchHandler {
      async find(): Promise<unknown> {
        return [];
      }
    }
    const asked = Schema.fromFields({ fields: { title: text(), limit: number() } });
    await using app = await boot(
      [Post],
      [Post],
      [
        {
          ctor: SearchHandler,
          operations: { find: { params: { input: asked, options }, output: [Post] } },
        },
      ],
    );
    const searched = Object.values(openApiOf(app as never).paths)
      .flatMap((path) => Object.values(path))
      .find((one) => one.operationId === 'search.find')!;
    const names = (searched.parameters as { name: string }[]).map((one) => one.name);

    expect(names).toEqual([...new Set(names)]);
    expect(names).toEqual(
      expect.arrayContaining(['title', 'limit', 'orderBy', 'status']),
    );
  });
});
