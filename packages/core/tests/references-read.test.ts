/** What a database keeps of the references is read off its tables, as soon as it can be reached. */
import { expect, it, vi } from 'vitest';
import { entity, primary, ref, text, type SchemaView } from '@fougere/schema';
import { createApp, frond, type Storage } from '../src/index.js';

class Author extends entity({ id: primary(text()) }) {}
class Post extends entity({ id: primary(text()), authorId: ref(Author) }) {}

it('waits for the first write where the database is out of reach as the app starts', async () => {
  const references = vi
    .fn(async () => new Map<string, 'restrict'>())
    .mockRejectedValueOnce(new Error('Disallowed operation called within global scope'));
  const rows = {
    create: async (row: object) => row,
    update: async () => undefined,
    delete: async () => true,
    findByKeys: async () => new Map(),
  };
  await using app = await createApp({
    fronds: [frond('blog', { entities: [Author, Post] })],
    storageFactory: (_entity: SchemaView, _name: string) => rows as unknown as Storage,
    sourceOf: () => 'db',
    enforces: () => true,
    references,
  });

  await expect(
    app.storageFor('post')!.create({ id: 'p1', authorId: 'nobody' }),
  ).rejects.toThrow(/no author holds it/);
  await expect(
    app.storageFor('post')!.create({ id: 'p2', authorId: 'nobody' }),
  ).rejects.toThrow();
  expect(references).toHaveBeenCalledTimes(2);
});
