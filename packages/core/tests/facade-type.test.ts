/** What a facade answers, as TypeScript reads it: a storage's list crosses it as a page, in one process as in two. */
import { expect, expectTypeOf, it } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import { createApp, frond, ListResult, type Facade, type Page } from '../src/index.js';

class Post extends entity({ id: primary(), title: text() }) {}

class PostHandler {
  async list(): Promise<ListResult<Post>> {
    return Object.assign([{ id: '1', title: 'Hi' }], {
      hasMore: true,
    }) as unknown as ListResult<Post>;
  }

  async titles(): Promise<string[]> {
    return ['Hi'];
  }
}

it('is a page where the handler answers a list, and what it says elsewhere', async () => {
  await using app = await createApp({
    fronds: [
      frond('blog', {
        entities: [Post],
        handlers: [
          {
            ctor: PostHandler,
            deps: [],
            operations: {
              list: { params: {}, output: ListResult(Post) },
              titles: { params: {}, output: { raw: 'string[]' } },
            },
          },
        ],
      }),
    ],
  });
  const posts = app.resolve<Facade<PostHandler>>('Facade<PostHandler>');
  const page = await posts.list();

  expectTypeOf(page).toEqualTypeOf<Page<Post>>();
  expectTypeOf(await posts.titles()).toEqualTypeOf<string[]>();
  expect(page).toEqual({ items: [{ id: '1', title: 'Hi' }], hasMore: true });
});
