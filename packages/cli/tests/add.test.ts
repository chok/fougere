/** `fougere add` — one more frond or app in a project that exists, whose own files stay as they are. */
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import ProjectWriter from '../fronds/scaffold/services/ProjectWriter.js';
import Shell from '../fronds/scaffold/services/Shell.js';
import { AppAddress } from '../src/AppAddress.js';
import { PackageManager } from '../src/scaffold/PackageManager.js';
import { Workspace } from '../src/scaffold/Workspace.js';
import { copyOf, fougere } from './terminal.js';

describe('fougere add frond', () => {
  let root: string;
  beforeEach(async () => {
    root = await copyOf('fixtures-call');
  });
  afterEach(() => rm(root, { recursive: true, force: true }));

  it('writes one the project serves at once', async () => {
    const added = await fougere(root, ['add', 'frond', 'billing', '--entity', 'Invoice']);

    expect(added.stdout).toContain('fronds/billing/handlers/InvoiceHandler.ts');
    expect(added).toMatchObject({ code: 0 });
    expect(
      JSON.parse(
        (await fougere(root, ['call', 'invoice.create', '--name', 'First'])).stdout,
      ),
    ).toMatchObject({ name: 'First' });
  });

  it.each([
    [
      ['add', 'frond', 'billing'],
      'What does billing hold? Name it: fougere add frond billing --entity Invoice',
    ],
    [
      ['add', 'frond', 'blog', '--entity', 'Invoice'],
      'The project already has a frond blog.',
    ],
    [['add', 'frond', 'news', '--entity', 'Post'], 'The frond blog serves Post already.'],
    [['add', 'frond', 'billing', '--entity', 'invoice'], "'invoice' is not a class name"],
    [['add', 'frond', 'Billing', '--entity', 'Invoice'], "'Billing' is not a frond name"],
    [
      ['add', 'service', 'billing'],
      "fougere add takes a frond or an app, not 'service'.",
    ],
    [['add', 'app', 'angular'], "No app is written for 'angular'."],
    [['new', 'other', '--blank'], 'You are inside the project'],
  ])('%j writes nothing and says why', async (typed, said) => {
    const { code, stderr } = await fougere(root, typed);

    expect(stderr).toContain(said);
    expect(code).toBe(1);
    expect(existsSync(join(root, 'fronds/billing'))).toBe(false);
  });
});

describe('fougere add app', () => {
  class RecordedShell extends Shell {
    override async create(
      _command: readonly string[],
      parent: string,
      dir: string,
    ): Promise<void> {
      await cp(join(import.meta.dirname, 'fixtures-shell/react'), join(parent, dir), {
        recursive: true,
      });
    }
  }

  let root: string;
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'fougere-add-'));
    new ProjectWriter().createWorkspace(root, 'shop');
  });
  afterEach(() => rm(root, { recursive: true, force: true }));

  it('makes it a member, and keeps what the project wrote in its own files', async () => {
    const workspace = new Workspace(root);
    workspace.manifest.change((content) => {
      content.scripts = { dev: 'fougere dev --port 4000', deploy: 'mine' };
    });
    await writeFile(join(root, 'pnpm-workspace.yaml'), '# mine\nsaveExact: false\n');
    await new ProjectWriter(new RecordedShell()).addTo(
      workspace,
      'react',
      'web',
      new PackageManager('pnpm'),
    );

    expect(workspace.manifest.read()).toMatchObject({
      workspaces: ['apps/*'],
      scripts: {
        dev: 'fougere dev --port 4000',
        deploy: 'mine',
        'dev:web': 'pnpm -C apps/web dev',
      },
    });
    expect(await readFile(join(root, 'pnpm-workspace.yaml'), 'utf8')).toBe(
      'packages:\n  - apps/*\n\n# mine\nsaveExact: false\n',
    );
    expect(existsSync(join(root, 'apps/web/package.json'))).toBe(true);
  });

  it('leaves nothing of an app its tool could not write', async () => {
    class BrokenShell extends Shell {
      override async create(): Promise<void> {
        throw new Error('no network');
      }
    }

    await expect(
      new ProjectWriter(new BrokenShell()).addTo(
        new Workspace(root),
        'react',
        'web',
        new PackageManager('pnpm'),
      ),
    ).rejects.toThrow('no network');
    expect(existsSync(join(root, 'apps/web'))).toBe(false);
  });

  it('moves where the other commands look for the project', async () => {
    expect(AppAddress.url(root, {})).toBe('http://127.0.0.1:4100');
    await new ProjectWriter(new RecordedShell()).addTo(
      new Workspace(root),
      'react',
      'web',
      new PackageManager('npm'),
    );

    expect(AppAddress.url(root, {})).toBe('http://127.0.0.1:3000');
    expect(AppAddress.url(root, { FOUGERE_URL: 'http://shop.test/' })).toBe(
      'http://shop.test',
    );
  });
});
