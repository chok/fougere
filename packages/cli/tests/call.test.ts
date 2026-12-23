/** `fougere call`: a flag is text, and each parameter reads it as what it is. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { TypedFlags } from '../src/call/TypedFlags.js';
import { copyOf, fougere } from './terminal.js';

let root: string;
beforeAll(async () => { root = await copyOf('fixtures-call'); });
afterAll(() => rm(root, { recursive: true, force: true }));

describe('the flags of a call', () => {
  it('reads a value after a space or an equals sign, a bare flag, and a name repeated', () => {
    const flags = new TypedFlags(['call', 'post.create', '--title', 'Hi', '--sub-title=--', '--pinned', '--tag', 'a', '--tag', 'b']);

    expect(flags.entries(['title', 'subTitle'])).toEqual([['title', 'Hi'], ['subTitle', '--'], ['pinned', true], ['tag', ['a', 'b']]]);
  });
});

describe('fougere call', () => {
  it.each([
    [['post.create', '--title', 'Hi', '--view-count', '3', '--tags', 'news'], ['"viewCount": 3', '"tags": [']],
    [['post.create', '--title', 'Hi', '--tags', 'news', '--tags', 'tech'], ['"news",', '"tech"']],
    [['post.page', '--limit', '3'], ['limit 3']],
    [['post.read', '--limit', '3'], ['number 3']],
  ])('%j answers', async (typed, answers) => {
    const { code, stdout } = await fougere(root, ['call', ...typed]);

    for (const answer of answers) expect(stdout).toContain(answer);
    expect(code).toBe(0);
  });

  it('names the flags of an operation that has no such one', async () => {
    const { code, stdout } = await fougere(root, ['call', 'post.read', '--limit', '3', '--zut', '1']);

    expect(stdout).toContain('post.read has no --zut. Its flags: --limit.');
    expect(code).toBe(1);
  });

  it('answers each name the shell completes it with', async () => {
    const { stdout } = await fougere(root, ['explain', '--names', 'operations']);
    const names = stdout.trim().split('\n');

    expect(names).toContain('post.read');
    expect((await fougere(root, ['call', 'post.list'])).code).toBe(0);
  });
});

describe('a refusal exits 1', () => {
  it.each([[['call']], [['serve', 'nowhere']], [['serve']], [['grant']], [['grant', 'blog']], [['freeze']], [['sync', 'blog']], [['build-frond']]])('%j', async (typed) => {
    expect((await fougere(root, typed)).code).toBe(1);
  });
});

describe('from a directory of the project', () => {
  it('reads the whole project', async () => {
    const { stdout } = await fougere(join(root, 'fronds/blog/entities'), ['check', '--json']);

    expect(JSON.parse(stdout)).toMatchObject({ fronds: 2, handlers: 2 });
  });
});
