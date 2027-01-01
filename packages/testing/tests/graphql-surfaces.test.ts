/** GraphQL answers the surfaces a project declares, each built at boot, and no other name. */
import { describe, expect, it, vi } from 'vitest';
import { entity, oneOf, primary, text } from '@fougere/schema';
import { Crud, createApp, crud, frond, type App } from '@fougere/core';
import { createMemorySource } from '@fougere/adapter-memory';
import '@fougere/adapter-graphql';
import { answered } from './web.js';

class Post extends entity({ id: primary(), status: oneOf('draft', 'published') }) {}
class PostStatus extends entity({ id: primary(), note: text() }) {}
class PostHandler extends Crud<Post> {}
class PostStatusHandler extends Crud<PostStatus> {}

const boot = (
  entities: unknown[],
  handlers: unknown[],
  surfaces: Record<string, string[]>,
) =>
  createApp({
    fronds: [frond('blog', { entities, handlers, surfaces } as never)],
    ...createMemorySource(),
    protocols: { graphql: {} },
  } as never) as Promise<App>;

describe('a surface asked over GraphQL', () => {
  it("answers when a frond declares it, and is nobody's request otherwise", async () => {
    await using app = await boot([Post], [crud(PostHandler, Post)], { public: ['post'] });
    const ask = (path: string) =>
      answered(app, 'POST', path, { body: { query: '{ posts { items { id } } }' } });

    expect((await ask('/graphql/public'))!.body).toEqual({
      data: { posts: { items: [] } },
    });
    expect(await ask('/graphql/invented')).toBeUndefined();
  });

  it('says nothing at boot of a frond another process serves, nor takes its surfaces for its own', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await using app = (await createApp({
      fronds: [
        frond('blog', {
          entities: [Post],
          handlers: [crud(PostHandler, Post)],
          surfaces: { partner: ['post'] },
        } as never),
        frond('notes', {
          entities: [PostStatus],
          handlers: [crud(PostStatusHandler, PostStatus)],
          surfaces: { public: ['postStatus'] },
        } as never),
      ],
      ...createMemorySource(),
      remotes: { blog: 'mem://blog' },
      remoteTransport: () => async () => undefined,
      protocols: { graphql: {} },
    } as never)) as App;
    const said = warned.mock.calls.flat().join(' ');
    warned.mockRestore();
    const ask = (path: string) =>
      answered(app, 'POST', path, { body: { query: '{ __typename }' } });

    expect(said).not.toContain('is not served');
    expect((await ask('/graphql/public'))!.body).toEqual({
      data: { __typename: 'Query' },
    });
    expect(await ask('/graphql/partner')).toBeUndefined();
  });

  it('refuses the boot when two types of one surface would take one name', async () => {
    const dedicated = { ...crud(PostStatusHandler, PostStatus), surface: 'admin' };

    await expect(
      boot([Post, PostStatus], [crud(PostHandler, Post), dedicated], { admin: ['post'] }),
    ).rejects.toThrow(
      /Surface 'admin': Two GraphQL types would be named `BlogPostStatus`/,
    );
  });
});
