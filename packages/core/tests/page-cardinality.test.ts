import { describe, expect, it } from 'vitest';
import { date, entity, json, list, primary, text, writeOnly } from '@fougere/schema';
import {
  createApp,
  createLocalRunner,
  createPeerRunner,
  frond,
  Invocation,
  Page,
  Present,
} from '../src/index.js';
import { memory } from './memory.js';

describe('a post without an items field', () => {
  class Post extends entity({
    id: primary(),
    title: text(),
    secret: writeOnly(text()),
  }) {}

  const visible = { id: '1', title: 'Fern' };
  const post = { ...visible, secret: 'private' };
  const page = { items: [post] };
  const projected = { items: [visible] };

  it.each([
    [
      'a declared page',
      { params: {}, output: Page(Post) },
      { ...page, total: 1 },
      { ...projected, total: 1 },
    ],
    [
      'an array returned as a page',
      { params: {}, output: Page(Post) },
      [post],
      projected,
    ],
    [
      'a declared page missing items',
      { params: {}, output: Page(Post) },
      { total: 0 },
      { total: 0 },
    ],
    [
      'an inline page type',
      { params: {}, output: { raw: '{ items: Post[] }' } },
      page,
      projected,
    ],
    ['a page returned as one post', { params: {}, output: Post }, page, projected],
    ['a page without a declared output', { params: {} }, page, projected],
    ['a contract without cardinality', { output: Post }, page, projected],
    [
      'a configured output',
      { params: {}, output: { raw: 'Promise<any>' } },
      page,
      projected,
      { 'post.search': { output: Post } },
    ],
    ['a declared array', { params: {}, output: [Post] }, [post], [visible]],
  ] as const)(
    'projects %s',
    async (...[, search, result, expected, operationsOverrides]) => {
      class PostHandler {
        search() {
          return result;
        }
      }

      await using app = await createApp({
        storageFactory: memory,
        fronds: [
          frond('blog', {
            entities: [Post],
            handlers: [{ ctor: PostHandler, operations: { search } }],
            operationsOverrides,
          }),
        ],
      });

      expect(await app.facadeFor('post')!.search!()).toEqual(expected);
    },
  );
});

describe.each([
  { kind: 'text', field: list(text()), items: ['fern'] },
  { kind: 'objects', field: list(json()), items: [{ id: 'leaf' }] },
])('a row with an items field containing $kind', ({ field, items }) => {
  class Post extends entity({
    id: primary(),
    items: field,
    published: date(),
    secret: writeOnly(text()),
  }) {}

  const published = new Date('2026-01-02T03:04:05.000Z');
  const post = { id: 'p1', items, published, secret: 'private' };
  const visible = { id: 'p1', items, published, label: 'Post p1' };
  const metadata = { total: 2, hasMore: true, endCursor: 'p1' };

  class PostHandler {
    find() {
      return post;
    }
    list() {
      return { items: [post], ...metadata };
    }
  }

  class PostPresenter extends Present<Post> {
    label(rows: Post[]) {
      return rows.map((row) => `Post ${row.id}`);
    }
  }

  const blog = frond('blog', {
    entities: [Post],
    handlers: [
      {
        ctor: PostHandler,
        operations: {
          find: { params: {}, output: Post },
          list: { params: {}, output: Page(Post) },
        },
      },
    ],
    presenters: [{ ctor: PostPresenter, extends: [Present, Post] }],
  });

  it('presents and encodes the row without touching its items', async () => {
    await using app = await createApp({ storageFactory: memory, fronds: [blog] });
    const run = createLocalRunner(app);

    expect(await run({ address: 'post', op: 'find' }, Invocation.empty)).toEqual({
      ...visible,
      published: published.toISOString(),
    });
    expect(await app.facadeFor('post')!.find!()).toEqual(visible);
  });

  it('presents and encodes the rows of a page and keeps its metadata', async () => {
    await using app = await createApp({ storageFactory: memory, fronds: [blog] });
    const run = createLocalRunner(app);

    expect(await run({ address: 'post', op: 'list' }, Invocation.empty)).toEqual({
      items: [{ ...visible, published: published.toISOString() }],
      ...metadata,
    });
    expect(await app.facadeFor('post')!.list!()).toEqual({
      items: [visible],
      ...metadata,
    });
  });

  it('decodes the dates of a row and a page from the remote contract', async () => {
    await using host = await createApp({ storageFactory: memory, fronds: [blog] });
    await using caller = await createApp({
      fronds: [],
      remotes: { blog: 'mem://blog' },
      remoteTransport: () => createPeerRunner(host),
    });
    const posts = caller.facadeFor('post')!;

    expect.soft(await posts.find!()).toEqual(visible);
    expect(await posts.list!()).toEqual({ items: [visible], ...metadata });
  });
});
