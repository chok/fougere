import { describe, it, expect } from 'vitest';
import { createContainer } from '@fougere/container';
import { createMemorySource } from '@fougere/adapter-memory';
import { entity, primary, ref, text } from '@fougere/schema';
import { crud, Crud, createApp, frond } from '@fougere/core';
import { answer } from '../src/answer.js';

class Author extends entity({ id: primary(), name: text() }) {}
class Post extends entity({ id: primary(), title: text(), authorId: ref(Author, { onDelete: 'cascade' }) }) {}
class AuthorHandler extends Crud<Author> {}
class PostHandler extends Crud<Post> {}

const posted = (method: string, params: Record<string, unknown>) => new Request('http://site.test/_fougere/call', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { params } }),
});

describe('an rpc message sent by a page', () => {
  it('is refused, and deletes nothing', async () => {
    await using app = await createApp({
      createContainer,
      storageFactory: createMemorySource().storageFactory,
      fronds: [frond('blog', {
        entities: [Author, Post],
        handlers: [crud(AuthorHandler, Author), crud(PostHandler, Post)],
      })],
    });
    await app.storageFor('author')!.create({ id: 'ada', name: 'Ada' });
    await app.storageFor('post')!.create({ id: 'p1', title: 'One', authorId: 'ada' });

    const response = await answer(app, posted('rpc.release', { entity: 'author', key: 'ada' }));

    expect(await response!.json()).toMatchObject({ error: { data: { code: 'FORBIDDEN' } } });
    expect(await app.storageFor('post')!.list()).toHaveLength(1);
  });
});
