/** A directory people write in too, while the app reads it. */
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import type { Storage } from '@fougere/core';
import { createFileSource } from '../src/index.js';

class Post extends entity({ slug: primary(), title: text() }) {}

let path: string;
let posts: Storage<Record<string, unknown>>;
const write = (file: string, content: string) => {
  writeFileSync(join(path, 'post', file), content);
};
beforeEach(() => {
  path = mkdtempSync(join(tmpdir(), 'fougere-files-'));
  mkdirSync(join(path, 'post'));
  posts = createFileSource({ path }).storageFactory(Post, 'post') as unknown as Storage<
    Record<string, unknown>
  >;
});
afterEach(() => {
  rmSync(path, { recursive: true, force: true });
});

describe('a file somebody named', () => {
  it.each(['été', 'mon article', '100%', 'a&b'])(
    '%s is a row like another',
    async (slug) => {
      write(`${slug}.json`, JSON.stringify({ slug, title: 'By hand' }));

      expect([...(await posts.list())]).toEqual([{ slug, title: 'By hand' }]);
      await posts.update(slug, { title: 'By the app' });
      expect(await posts.findById(slug)).toMatchObject({ title: 'By the app' });
      expect(
        readdirSync(join(path, 'post')).map((name) => name.normalize('NFC')),
      ).toEqual([`${slug}.json`]);
    },
  );

  it('gives its name to a row that does not say its key', async () => {
    write('hello.yaml', 'title: Hello\n');

    expect([...(await posts.list())]).toEqual([{ slug: 'hello', title: 'Hello' }]);
  });

  it.each([
    ['broken.json', '{"title": }'],
    ['empty.json', ''],
    ['list.yaml', '- a\n'],
  ])('is named when it cannot be read: %s', async (file, content) => {
    write(file, content);

    await expect(posts.list()).rejects.toThrow(join(path, 'post', file));
  });
});

describe('a row read while it is written', () => {
  it('is the one before or the one after, never a half', async () => {
    const title = (letter: string) => letter.repeat(2_000_000);
    await posts.create({ slug: 'big', title: title('a') });
    let isWriting = true;
    const writing = (async () => {
      for (const letter of 'bcdefghij')
        await posts.update('big', { title: title(letter) });
      isWriting = false;
    })();
    while (isWriting)
      expect((await posts.findById('big'))!.title).toHaveLength(2_000_000);
    await writing;

    expect(readdirSync(join(path, 'post'))).toEqual(['big.json']);
  });

  it('is left out of a list when it is deleted meanwhile', async () => {
    const slugs = Array.from({ length: 200 }, (_, at) => `p${at}`);
    for (const slug of slugs) write(`${slug}.json`, JSON.stringify({ slug, title: 'x' }));
    const [rows] = await Promise.all([
      posts.list(),
      ...slugs.map((slug) => posts.delete(slug)),
    ]);

    expect(rows.length).toBeLessThanOrEqual(200);
    expect([...(await posts.list())]).toEqual([]);
  });
});
