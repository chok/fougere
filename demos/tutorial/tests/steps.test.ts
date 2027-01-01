/**
 * Every claim a tutorial step makes, checked against the step itself: the request of "try it"
 * answers what the page prints, and the aside refuses as said.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { testApp } from '@fougere/testing';
import { bootApp } from '@fougere/defaults';
import { answer } from '@fougere/app/answer';
import { Project } from '@fougere/core/node';
import { Topology, AppCard, type App } from '@fougere/core';

vi.setConfig({ testTimeout: 30_000 });

const STEPS = join(import.meta.dirname, '..', 'steps');
const names = readdirSync(STEPS)
  .filter((name) => !name.startsWith('.'))
  .sort();

interface Step {
  try?: {
    request?: { method: string; path: string; body?: unknown; twice?: boolean };
    status?: number;
    contains?: string;
    log?: string;
  };
  todo?: { files: string[]; do: string; doWith?: Record<string, string>; why: string }[];
}

const stepOf = (name: string): Step =>
  JSON.parse(readFileSync(join(STEPS, name, 'STEP.json'), 'utf8'));

const send = async (app: App, method: string, path: string, body?: unknown) => {
  const response = await answer(
    app,
    new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  if (!response) throw new Error(`no door answers ${method} ${path}`);

  return { status: response.status, text: await response.text() };
};

const filesUnder = (root: string, directory: string): Map<string, string> => {
  const files = new Map<string, string>();
  const walk = (here: string) => {
    for (const name of readdirSync(here)) {
      const path = join(here, name);
      if (statSync(path).isDirectory()) walk(path);
      else files.set(relative(root, path), readFileSync(path, 'utf8'));
    }
  };
  walk(join(root, directory));

  return files;
};

afterEach(() => vi.restoreAllMocks());

/** What a reader sees of a step: its files, the tooling around them and the manifest aside. */
const shownFiles = (root: string): Map<string, string> => {
  const files = new Map<string, string>();
  const walk = (here: string) => {
    for (const name of readdirSync(here)) {
      if (name.startsWith('.') || name === 'node_modules') continue;
      const path = join(here, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name !== 'STEP.json' && name !== 'tsconfig.json')
        files.set(relative(root, path), readFileSync(path, 'utf8'));
    }
  };
  walk(root);

  return files;
};

describe.each(names)('step %s', (name) => {
  const step = stepOf(name);

  const before = names[names.indexOf(name) - 1];

  it.runIf(before !== undefined)(
    'lists a task for every file it writes, and only those',
    () => {
      const now = shownFiles(join(STEPS, name));
      const previous = shownFiles(join(STEPS, before!));
      const written = [...now.keys()].filter(
        (path) => previous.get(path) !== now.get(path),
      );
      const listed = (step.todo ?? []).flatMap((task) => task.files);

      expect(listed.filter((path) => !written.includes(path))).toEqual([]);
      expect(
        written.filter(
          (path) => !path.endsWith('package.json') && !listed.includes(path),
        ),
      ).toEqual([]);
    },
  );

  it.runIf(step.try?.request !== undefined)(
    'answers "try it" as the page prints it',
    async () => {
      const logged: string[] = [];
      for (const method of ['log', 'info'] as const) {
        vi.spyOn(console, method).mockImplementation((...args) => {
          logged.push(args.join(' '));
        });
      }
      const app = await testApp({ root: join(STEPS, name) });
      const request = step.try!.request!;
      let path = request.path;
      if (path.includes(':id')) {
        const created = await send(app, 'POST', '/api/blog/posts', { title: 'Hi' });
        path = path.replace(':id', JSON.parse(created.text).id);
      }
      if (request.twice) await send(app, request.method, path, request.body);
      const answered = await send(app, request.method, path, request.body);

      expect(answered.status).toBe(step.try!.status);
      if (step.try!.contains) expect(answered.text).toContain(step.try!.contains);
      for (const line of step.try!.log?.split('\n') ?? []) {
        expect(
          logged.some((written) => written.endsWith(line)),
          line,
        ).toBe(true);
      }
      await app.dispose();
    },
  );
});

describe('what the steps say beside "try it"', () => {
  it('step 1 lets a PATCH publish, which step 3 closes', async () => {
    for (const [name, status] of [
      ['1-an-entity', 200],
      ['3-a-rule', 422],
    ] as const) {
      const app = await testApp({ root: join(STEPS, name) });
      const created = JSON.parse(
        (await send(app, 'POST', '/api/blog/posts', { title: 'Hi' })).text,
      );
      const patched = await send(app, 'PATCH', `/api/blog/posts/${created.id}`, {
        status: 'published',
      });

      expect(patched.status, name).toBe(status);
      if (status === 422) expect(patched.text).toContain('status: Read-only');
      await app.dispose();
    }
  });

  it('step 4 refuses a second Mailer, naming both', async () => {
    // Among the steps, so the copy resolves the same packages and the same tsconfig.
    const copy = mkdtempSync(join(STEPS, '.aside-'));
    cpSync(join(STEPS, '4-a-port'), copy, { recursive: true });
    writeFileSync(
      join(copy, 'fronds/blog/services/FakeMailer.ts'),
      "import Mailer from './Mailer.js';\n\nexport default class FakeMailer extends Mailer {\n  async send(): Promise<void> {}\n}\n",
    );

    try {
      await expect(testApp({ root: copy })).rejects.toThrow(
        /port-implemented-twice[\s\S]*(ConsoleMailer[\s\S]*FakeMailer|FakeMailer[\s\S]*ConsoleMailer)/,
      );
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });

  it('step 5 stands AuditMailer in front of ConsoleMailer', async () => {
    const app = await testApp({ root: join(STEPS, '5-a-wrapper') });
    const mailer = app.extensionPoints().find((one) => one.point === 'Mailer');

    expect(mailer?.answers).toEqual(['AuditMailer', 'ConsoleMailer']);
    await app.dispose();
  });

  it('step 6 moves the mailer and its wrapper into mail', async () => {
    const app = await testApp({ root: join(STEPS, '6-an-event') });
    const mailer = app.extensionPoints().find((one) => one.point === 'Mailer');

    expect(mailer).toMatchObject({
      frond: 'mail',
      answers: ['AuditMailer', 'ConsoleMailer'],
    });
    await app.dispose();
  });

  it('step 5 changes no handler of step 4', () => {
    const handlers = (name: string) =>
      filesUnder(join(STEPS, name), 'fronds/blog/handlers');

    expect(handlers('5-a-wrapper')).toEqual(handlers('4-a-port'));
  });

  it('steps 2, 7 and 8 change no line under fronds/', () => {
    for (const [name, before] of [
      ['2-a-source', '1-an-entity'],
      ['7-an-app', '6-an-event'],
      ['8-split', '7-an-app'],
    ]) {
      expect(filesUnder(join(STEPS, name), 'fronds'), name).toEqual(
        filesUnder(join(STEPS, before), 'fronds'),
      );
    }
  });

  it('step 0 is what npm create fougere --blank writes', () => {
    const starter = join(
      import.meta.dirname,
      '..',
      '..',
      '..',
      'packages',
      'cli',
      'templates',
      'workspace',
    );
    const written = (root: string, file: string) =>
      readFileSync(join(root, file), 'utf8');

    expect(written(join(STEPS, '0-start'), 'fougere.config.ts')).toBe(
      written(starter, 'fougere.config.ts'),
    );
    expect(JSON.parse(written(join(STEPS, '0-start'), 'package.json'))).toEqual({
      ...JSON.parse(written(starter, 'package.json')),
      name: 'my-blog',
    });
  });

  it('step 2 refuses the boot until the table exists, as "try it" prints', async () => {
    const copy = mkdtempSync(join(STEPS, '.aside-'));
    cpSync(join(STEPS, '2-a-source'), copy, { recursive: true });

    try {
      await expect(bootApp(copy)).rejects.toThrow(
        /The database is missing 1 change\(s\) from the entities:[\s\S]*posts — no table/,
      );
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });

  it('step 7 serves what its page calls', async () => {
    const page = readFileSync(
      join(STEPS, '7-an-app', 'apps/nuxt/app/pages/posts.vue'),
      'utf8',
    );
    const app = await testApp({ root: join(STEPS, '7-an-app') });
    const operations = AppCard.write(app)
      .fronds.flatMap((frond) => frond.facades)
      .filter((facade) => facade.name === 'post')
      .flatMap((facade) => facade.ops.map((op) => op.name));

    for (const name of page.matchAll(/\(post, '(\w+)'\)/g))
      expect(operations).toContain(name[1]);
    await app.dispose();
  });

  it('step 8 places mail elsewhere', async () => {
    expect(
      new Topology(await new Project(join(STEPS, '8-split')).config()).addresses(),
    ).toEqual({ mail: 'http://127.0.0.1:4100' });
  });
});
