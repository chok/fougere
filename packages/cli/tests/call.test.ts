/** `fougere call`: a flag is text, and each parameter reads it as what it is. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TypedFlags } from '../src/command/TypedFlags.js';
import { copyOf, fougere } from './terminal.js';

let root: string;
beforeAll(async () => {
  root = await copyOf('fixtures-call');
});
afterAll(() => rm(root, { recursive: true, force: true }));

describe('the flags of a call', () => {
  it('reads a value after a space or an equals sign, a bare flag, and a name repeated', () => {
    const flags = new TypedFlags([
      'call',
      'post.create',
      '--title',
      'Hi',
      '--sub-title=--',
      '--pinned',
      '--tag',
      'a',
      '--tag',
      'b',
    ]);

    expect(flags.entries(['title', 'subTitle'])).toEqual([
      ['title', 'Hi'],
      ['subTitle', '--'],
      ['pinned', true],
      ['tag', ['a', 'b']],
    ]);
  });
});

describe('fougere call', () => {
  it.each([
    [
      ['post.create', '--title', 'Hi', '--view-count', '3', '--tags', 'news'],
      ['"viewCount": 3', '"tags": ['],
    ],
    [
      ['post.create', '--title', 'Hi', '--tags', 'news', '--tags', 'tech'],
      ['"news",', '"tech"'],
    ],
    [['post.page', '--limit', '3'], ['limit 3']],
    [['post.read', '--limit', '3'], ['number 3']],
  ])('%j answers', async (typed, answers) => {
    const { code, stdout } = await fougere(root, ['call', ...typed]);

    for (const answer of answers) expect(stdout).toContain(answer);
    expect(code).toBe(0);
  });

  it('names the flags of an operation that has no such one', async () => {
    const { code, stderr } = await fougere(root, [
      'call',
      'post.read',
      '--limit',
      '3',
      '--zut',
      '1',
    ]);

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

describe('what a call says beside its answer', () => {
  it('is that nothing is kept, once something was written, and nothing of it on the output', async () => {
    const [written, read] = await Promise.all([
      fougere(root, ['call', 'post.create', '--title', 'Hi', '--tags', 'news']),
      fougere(root, ['call', 'post.list']),
    ]);

    expect(written.stderr).toContain(
      'Nothing of this is kept: the project has no sources:.',
    );
    expect(JSON.parse(written.stdout)).toMatchObject({ title: 'Hi' });
    expect(read.stderr).toBe('');
  });

  it.each([
    [['post'], 'Which operation of post? It serves '],
    [['pst'], "'pst' names no operation. Did you mean 'post'?"],
    [['post.lst'], "post has no lst. Did you mean 'post.list'?"],
  ])('%j says what to type', async (typed, said) => {
    const { code, stderr } = await fougere(root, ['call', ...typed]);

    expect(stderr).toContain(said);
    expect(code).toBe(1);
  });
});

describe('a call to a process that is not started', () => {
  it('says where it should be and how to start it, with no stack', async () => {
    const split = await copyOf('fixtures-call');
    try {
      await writeFile(
        join(split, 'fougere.config.ts'),
        "export default { processes: { back: { url: 'http://127.0.0.1:9', fronds: ['blog'] } } };\n",
      );
      const { code, stderr } = await fougere(split, ['call', 'post.list']);

      expect(stderr).toBe(
        '■  back does not answer at http://127.0.0.1:9.\n   Start it: fougere dev back\n',
      );
      expect(code).toBe(1);
    } finally {
      await rm(split, { recursive: true, force: true });
    }
  });
});

describe('a command typed below the root of the project', () => {
  it('finds the project it is in', async () => {
    const { code, stdout } = await fougere(join(root, 'fronds'), [
      'call',
      'post.list',
      '--json',
    ]);

    expect(JSON.parse(stdout)).toEqual({ items: [], hasMore: false });
    expect(code).toBe(0);
  });
});

describe('fougere ports', () => {
  it('shows the registries of Fougere itself with `--all` alone', async () => {
    const [chosen, all] = [
      await fougere(root, ['ports']),
      await fougere(root, ['ports', '--all']),
    ];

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
    [
      ['sync', 'mail', '--from', 'http://127.0.0.1:1'],
      'Nothing answers at http://127.0.0.1:1. Is the frond running?',
    ],
    [['call', 'post.create'], 'Usage: fougere call post.create --title … --tags …'],
  ])('%j says what to type', async (typed, said) => {
    const { code, stdout, stderr } = await fougere(root, typed);

    expect(stderr).toContain(said);
    expect(stdout).toBe('');
    expect(code).toBe(1);
  });

  it('gives the flags of an operation', async () => {
    const { stdout } = await fougere(root, ['call', 'post.create', '--help']);

    expect(stdout).toMatch(/--title\s+text\s+required/);
    expect(stdout).toMatch(/--view-count\s+number/);
  });
});

describe('a refusal exits 1', () => {
  it.each([
    [['call']],
    [['serve', 'nowhere']],
    [['serve']],
    [['grant']],
    [['grant', 'blog']],
    [['freeze']],
    [['sync', 'blog']],
    [['pack']],
  ])('%j', async (typed) => {
    expect((await fougere(root, typed)).code).toBe(1);
  });
});

describe('from a directory of the project', () => {
  it('reads the whole project', async () => {
    const { stdout } = await fougere(join(root, 'fronds/blog/entities'), [
      'check',
      '--json',
    ]);

    expect(JSON.parse(stdout)).toMatchObject({ fronds: 2, handlers: 2 });
  });
});

describe('a command typed outside a project', () => {
  it('refuses, where an empty answer would read as an empty project', async () => {
    const nowhere = await mkdtemp(join(tmpdir(), 'fougere-nowhere-'));
    try {
      const refused = await Promise.all(
        [['explain'], ['check'], ['dev'], ['migrate']].map((typed) =>
          fougere(nowhere, typed),
        ),
      );

      for (const { code, stderr } of refused) {
        expect(stderr).toContain('No Fougere project here, nor above.');
        expect(code).toBe(1);
      }
      expect((await fougere(root, ['check', '--root', nowhere])).stderr).toContain(
        `No Fougere project in ${nowhere}.`,
      );
      expect((await fougere(nowhere, ['explain', '--help'])).code).toBe(0);
      expect((await fougere(nowhere, ['completion', 'zsh'])).code).toBe(0);
    } finally {
      await rm(nowhere, { recursive: true, force: true });
    }
  });
});

describe('the help of a command', () => {
  it('names what it takes, a choice by its words, and an example', async () => {
    const { stdout } = await fougere(root, ['new', '--help']);

    expect(stdout).toContain('Usage: fougere new [name] [flags]');
    expect(stdout).toMatch(/--package-manager\s+npm\|pnpm\|bun\|yarn/);
    expect(stdout).toContain('Example: fougere new shop');
    expect(stdout).not.toContain('--local');
    expect(stdout).not.toContain('Default: )');
  });
});
