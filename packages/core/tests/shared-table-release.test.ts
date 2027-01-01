/**
 * Two fronds declare one table, and only one view of it holds the `ref()`: a deletion reads and writes
 * the rows naming the target through that view, whichever frond was listed first.
 */
import { describe, expect, it } from 'vitest';
import type { Container } from '@fougere/container';
import { entity, optional, primary, ref, text } from '@fougere/schema';
import { createApp, frond, storageOver, type Storage, type Store } from '../src/index.js';
import { Key } from '../src/wire/Key.js';
import { mapStore } from './memory.js';

class Publisher extends entity({ id: primary(), name: text() }) {}
class Author extends entity({ id: primary(), bio: optional(text()) }) {}

/** The author as the shop sees it, naming a publisher. */
const naming = (onDelete: 'restrict' | 'cascade' | 'set null') =>
  class Author extends entity({
    id: primary(),
    publisherId: optional(ref(Publisher, { onDelete })),
  }) {};

async function shop(onDelete: 'restrict' | 'cascade' | 'set null') {
  const tables = new Map<string, Store>();
  const app = await createApp({
    fronds: [
      frond('blog', { entities: [Publisher, Author] }),
      frond('shop', { entities: [naming(onDelete)] }),
    ],
    storageFactory: storageOver(
      (_view, name) => tables.get(name) ?? tables.set(name, mapStore()).get(name)!,
    ),
  });
  const rows = (name: string, entityName: string) =>
    app.resolve<Container>(`frond:${name}`).resolve<Storage>(Key.storage(entityName));
  const publishers = rows('blog', 'publisher');
  const authors = rows('shop', 'author');
  await publishers.create({ id: 'p', name: 'Gallimard' });
  await authors.create({ id: 'a', publisherId: 'p' });

  return { app, publishers, authors };
}

describe('deleting a row another view of a shared table names', () => {
  it('empties the field on `set null`', async () => {
    const { app, publishers, authors } = await shop('set null');
    await using _ = app;

    expect(await publishers.delete('p')).toBe(true);
    expect(await authors.findById('a')).toEqual({ id: 'a', publisherId: null });
  });

  it('takes the row out on `cascade`', async () => {
    const { app, publishers, authors } = await shop('cascade');
    await using _ = app;

    expect(await publishers.delete('p')).toBe(true);
    expect(await authors.findById('a')).toBeUndefined();
  });

  it('refuses on `restrict`, and nothing moves', async () => {
    const { app, publishers, authors } = await shop('restrict');
    await using _ = app;

    await expect(publishers.delete('p')).rejects.toThrow(
      /1 author row\(s\) still point to this one through publisherId/,
    );
    expect(await authors.findById('a')).toEqual({ id: 'a', publisherId: 'p' });
  });
});
