/** `fougere call`: a flag is text, and each parameter reads it as what it is. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { TypedFlags } from '../src/command/TypedFlags.js';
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
    const { code, stderr } = await fougere(root, ['call', 'post.read', '--limit', '3', '--zut', '1']);

    expect(stderr).toContain('post.read has no --zut.');
    expect(stderr).toContain('Usage: fougere call post.read --limit …');
    expect(code).toBe(1);
  });

  it('answers each name the shell completes it with', async () => {
    const { stdout } = await fougere(root, ['explain', '--names', 'operations']);
    const names = stdout.trim().split('\n');

    expect(names).toContain('post.read');
    expect((await fougere(root, ['call', 'post.list'])).code).toBe(0);
  });
});

describe('a command typed below the root of the project', () => {
  it('finds the project it is in', async () => {
    const { code, stdout } = await fougere(join(root, 'fronds'), ['call', 'post.list', '--json']);

    expect(JSON.parse(stdout)).toEqual({ items: [], hasMore: false });
    expect(code).toBe(0);
  });
});

describe('fougere ports', () => {
  it('shows the registries of Fougere itself with `--all` alone', async () => {
    const [chosen, all] = [await fougere(root, ['ports']), await fougere(root, ['ports', '--all'])];

    expect(chosen.stdout).not.toContain('boundary alias');
    expect(chosen.stderr).toContain('Every registry: fougere ports --all');
    expect(all.stdout).toContain('boundary alias');
  });
});

describe('what a pipe receives', () => {
  it('is the JSON of a call and nothing else', async () => {
    const { stdout } = await fougere(root, ['call', 'post.list', '--json']);

    expect(JSON.parse(stdout)).toEqual({ items: [], hasMore: false });
  });

  it('is the lines of an .env for keys and grant', async () => {
    const keys = await fougere(root, ['keys']);
    const again = await fougere(root, ['keys']);
    const grant = await fougere(root, ['grant', 'elsewhere']);
    await rm(join(root, 'fougere.key'));

    expect(keys.stdout).toMatch(/^FOUGERE_ROOT_KEY=\S+\n$/);
    expect(again).toMatchObject({ code: 0, stdout: keys.stdout });
    expect(grant.stdout).toMatch(/^FOUGERE_KEY=\S+\nFOUGERE_GRANT=\S+\n$/);
    expect(grant.stderr).toContain("no frond 'elsewhere'");
  });
});

describe('what a command says of itself', () => {
  it('is listed by the moment one types it', async () => {
    const { code, stdout } = await fougere(root, ['help']);

    expect(code).toBe(0);
    expect(stdout.indexOf('Start')).toBeLessThan(stdout.indexOf('Database'));
    expect(stdout).not.toContain('Other');
  });

  it.each([
    [['chek'], "Unknown command 'chek'. Did you mean 'check'?"],
    [['check', '--jsn'], "fougere check has no --jsn. Did you mean '--json'?"],
    [['sync', 'mail'], 'Usage: fougere sync <frond> --from …'],
    [['check', 'elsewhere'], 'Use --root elsewhere for a project elsewhere.'],
    [['completion', 'fish'], "No completion for 'fish': zsh or bash."],
    [['sync', 'mail', '--from', 'localhost:4100'], 'Write http://localhost:4100'],
    [['sync', 'mail', '--from', 'http://127.0.0.1:1'], 'Nothing answers at http://127.0.0.1:1. Is the frond running?'],
    [['call', 'post.create'], 'Usage: fougere call post.create --title … --tags …'],
  ])('%j says what to type', async (typed, said) => {
    const { code, stdout, stderr } = await fougere(root, typed);

    expect(stderr).toContain(said);
    expect(stdout).toBe('');
    expect(code).toBe(1);
  });

  it('gives the flags of an operation', async () => {
    const { stdout } = await fougere(root, ['call', 'post.create', '--help']);

    expect(stdout).toMatch(/--title text\s+required/);
    expect(stdout).toMatch(/--view-count number/);
  });
});

describe('a refusal exits 1', () => {
  it.each([[['call']], [['serve', 'nowhere']], [['serve']], [['grant']], [['grant', 'blog']], [['freeze']], [['sync', 'blog']], [['pack']]])('%j', async (typed) => {
    expect((await fougere(root, typed)).code).toBe(1);
  });
});

describe('from a directory of the project', () => {
  it('reads the whole project', async () => {
    const { stdout } = await fougere(join(root, 'fronds/blog/entities'), ['check', '--json']);

    expect(JSON.parse(stdout)).toMatchObject({ fronds: 2, handlers: 2 });
  });
});
