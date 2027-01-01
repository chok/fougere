/** An app, or a surface of it, that only reads answers over GraphQL: a schema states no mutation it has not. */
import { describe, expect, it } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import { createApp, frond, type App } from '@fougere/core';
import '@fougere/adapter-graphql';
import { answered } from './web.js';

class Post extends entity({ id: primary(), title: text() }) {}
class PostHandler {
  async findLatest(): Promise<Post[]> {
    return [{ id: 'p', title: 'Hello' }] as Post[];
  }
}

const blog = frond('blog', {
  entities: [Post],
  handlers: [
    { ctor: PostHandler, operations: { findLatest: { params: {}, output: [Post] } } },
  ],
});

describe('an app that only reads', () => {
  it('boots and answers over GraphQL', async () => {
    await using app = (await createApp({
      fronds: [blog],
      protocols: { graphql: {} },
    } as never)) as App;

    expect(
      (
        await answered(app, 'POST', '/graphql', {
          body: { query: '{ findLatest { title } }' },
        })
      )?.body,
    ).toEqual({ data: { findLatest: [{ title: 'Hello' }] } });
  });

  it('answers on a surface that only reads, beside a default one that writes', async () => {
    const PublicPost = class PostHandler {
      async findLatest(): Promise<Post[]> {
        return [{ id: 'p', title: 'Public' }] as Post[];
      }
    };
    class PostHandler {
      async publish(): Promise<boolean> {
        return true;
      }
    }
    const press = frond('press', {
      entities: [Post],
      handlers: [
        { ctor: PostHandler, operations: { publish: { params: {}, output: 'boolean' } } },
        {
          ctor: PublicPost,
          surface: 'public',
          operations: { findLatest: { params: {}, output: [Post] } },
        },
      ],
    });
    await using app = (await createApp({
      fronds: [press],
      protocols: { graphql: {} },
    } as never)) as App;

    expect(
      (
        await answered(app, 'POST', '/graphql/public', {
          body: { query: '{ findLatest { title } }' },
        })
      )?.body,
    ).toEqual({ data: { findLatest: [{ title: 'Public' }] } });
  });
});
