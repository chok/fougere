/** What was read is the reader's: a change is kept by `update`, as it is by a database. */
import { expect, it } from 'vitest';
import { date, entity, json, list, primary, text } from '@fougere/schema';
import { createMemorySource } from '../src/index.js';

class Post extends entity({
  id: primary(),
  tags: list(text()),
  meta: json(),
  at: date(),
}) {}
const row = () => ({ id: 'p', tags: ['a'], meta: { views: 1 }, at: new Date(0) });

it('changes nothing that is kept, whether given or read', async () => {
  const posts = createMemorySource().storageFactory(Post, 'post');
  const given = row();
  await posts.create(given);
  given.tags.push('given');
  const [read] = (await posts.list()) as unknown as ReturnType<typeof row>[];
  read!.tags.push('read');
  read!.meta.views = 99;
  read!.at.setFullYear(1999);

  expect(await posts.findById('p')).toEqual(row());
});
