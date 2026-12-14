import { expect, it } from 'vitest';
import '@fougere/adapter-rest';
import { createMemoryStorage } from '@fougere/adapter-memory';
import { createContainer } from '@fougere/container';
import { createApp, Crud, crud, frond } from '@fougere/core';
import { entity, list, primary, text, writeOnly } from '@fougere/schema';
import { answered } from './web.js';

class Post extends entity({ id: primary(), items: list(text()), secret: writeOnly(text()) }) {}
class PostHandler extends Crud<Post> {}

it('omits write-only fields on both REST reads when a post has an items field', async () => {
  await using app = await createApp({
    createContainer,
    storageFactory: createMemoryStorage,
    protocols: { rest: {} },
    fronds: [frond('blog', { entities: [Post], handlers: [crud(PostHandler, Post)] })],
  });
  const items = ['fern'];
  const { id } = await app.storageFor<Post>('post')!.create({ items, secret: 'private' });
  const single = await answered(app, 'GET', `/api/blog/posts/${id}`);
  const page = await answered(app, 'GET', '/api/blog/posts');

  expect(single?.status).toBe(200);
  expect(single?.body).toEqual({ id, items });
  expect(page?.status).toBe(200);
  expect(page?.body).toHaveProperty('items', [{ id, items }]);
});
