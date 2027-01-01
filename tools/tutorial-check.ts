/**
 * Does the tutorial work as a reader types it? `demos/tutorial/tests` checks what each step
 * CLAIMS, inside the workspace, through a request it describes apart from the page. This runs
 * what the page PRINTS, in one package manager's words, on a project created and installed
 * from this commit's tarballs outside the workspace — where a second copy of Fougere, a
 * `curl` with no content type and an `$ID` nothing set were each one command away.
 *
 * A task is prose, so the step's files stand for it: they are what the reader has once the
 * task is done. `TUTORIAL_MANAGERS` narrows the managers (`pnpm`, the default, `npm,bun`).
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { PackageManager } from '../packages/cli/src/scaffold/PackageManager.ts';
import { Workspace } from '../packages/cli/dist/src/scaffold/Workspace.js';
import { tutorialPages } from '../site/apps/web/modules/tutorial.ts';
import { fromTarballs, packAll } from './tarballs.ts';

const ROOT = process.cwd();
const STEPS = path.join(ROOT, 'demos/tutorial/steps');
const PROJECT = 'my-blog';
const WAIT_MS = 360_000;

interface Step {
  try?: { contains?: string; log?: string; output: string };
}

interface Page {
  install?: Record<string, string>;
  start?: Record<string, string>;
  tryIt?: { said: Record<string, string> };
}

/** A process the reader left running, and everything it printed. */
interface Running {
  child: ChildProcess;
  printed: () => string;
}

const work = mkdtempSync(path.join(tmpdir(), 'fougere-tutorial-'));
const managers = (process.env.TUTORIAL_MANAGERS?.split(',') ?? [
  'pnpm',
]) as PackageManager['name'][];

const plain = (text: string) => stripVTControlCharacters(text);

const pageOf = (markdown: string): Page =>
  Object.fromEntries(
    markdown
      .split('\n---\n')[0]!
      .split('\n')
      .slice(1)
      .map((line) => line.match(/^(\w+): (.*)$/))
      .filter((match) => match !== null)
      .map(([, key, value]) => [key, JSON.parse(value!)]),
  );

const shownFiles = (root: string): string[] =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
    .filter(
      (file) =>
        !file
          .split(path.sep)
          .some((part) => part.startsWith('.') || part === 'node_modules'),
    )
    .filter(
      (file) =>
        !['STEP.json', 'package.json', 'tsconfig.json'].includes(path.basename(file)),
    );

const agentOf = (name: PackageManager['name']): string => {
  const version = execFileSync(name, ['--version'], { cwd: tmpdir(), encoding: 'utf8' })
    .trim()
    .split('\n')
    .at(-1);

  return `${name}/${version} npm/? node/${process.version} ${process.platform} ${process.arch}`;
};

function shell(line: string, cwd: string): string {
  try {
    return execFileSync('sh', ['-c', line], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: WAIT_MS,
    });
  } catch (error) {
    const failed = error as { stdout?: string; stderr?: string };
    throw new Error(`\`${line}\` failed:\n${failed.stdout ?? ''}${failed.stderr ?? ''}`, {
      cause: error,
    });
  }
}

function started(line: string, cwd: string): Running {
  const child = spawn('sh', ['-c', line], {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  });
  let printed = '';
  child.stdout!.on('data', (chunk) => {
    printed += chunk;
  });
  child.stderr!.on('data', (chunk) => {
    printed += chunk;
  });

  return { child, printed: () => plain(printed) };
}

function stopped(running: Running | undefined): undefined {
  if (running?.child.exitCode === null) {
    try {
      process.kill(-running.child.pid!, 'SIGTERM');
    } catch {
      return undefined;
    }
  }

  return undefined;
}

/** A server on its way out still answers, and would be taken for the one started after it. */
async function gone(running: Running | undefined): Promise<void> {
  if (!running) return;
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    try {
      process.kill(-running.child.pid!, 0);
    } catch {
      return;
    }
    await new Promise((wake) => setTimeout(wake, 100));
  }

  throw new Error(`The server did not stop:\n${running.printed()}`);
}

async function until<T>(
  what: string,
  attempt: () => Promise<T | undefined>,
  running?: Running,
): Promise<T> {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const found = await attempt().catch(() => undefined);
    if (found !== undefined) return found;
    if (running && running.child.exitCode !== null) break;
    await new Promise((wake) => setTimeout(wake, 2000));
  }

  throw new Error(
    `${what}${running ? `\n--- what it printed:\n${running.printed()}` : ''}`,
  );
}

const answering = (url: string) =>
  until(`nothing answered at ${url}`, async () => (await fetch(url)).status || undefined);

const portsIn = (command: string): string[] => [
  ...new Set([...command.matchAll(/localhost:(\d+)/g)].map((match) => match[1]!)),
];

function printedEvery(lines: string | undefined, printed: string, where: string): void {
  for (const line of lines?.split('\n') ?? []) {
    if (!printed.includes(line))
      throw new Error(`${where} never printed \`${line}\`:\n${printed}`);
  }
}

/** The reader's files once the step's tasks are done: what it shows, and what it took away. */
function edited(
  project: string,
  step: string,
  before: string | undefined,
  manager: PackageManager,
  tarball: Record<string, string>,
): void {
  const now = shownFiles(step);
  for (const file of before ? shownFiles(before).filter((old) => !now.includes(old)) : [])
    rmSync(path.join(project, file), { force: true });
  for (const file of now) {
    mkdirSync(path.dirname(path.join(project, file)), { recursive: true });
    cpSync(path.join(step, file), path.join(project, file));
  }

  const stated = JSON.parse(
    readFileSync(path.join(step, 'package.json'), 'utf8'),
  ) as Record<string, unknown>;
  const manifest = path.join(project, 'package.json');
  const written = JSON.parse(readFileSync(manifest, 'utf8')) as Record<string, unknown>;
  const gained = Object.keys(stated).filter(
    (key) =>
      !key.endsWith('ependencies') &&
      JSON.stringify(stated[key]) !== JSON.stringify(written[key]),
  );
  if (gained.length === 0) return;

  for (const key of gained) written[key] = stated[key];
  writeFileSync(manifest, JSON.stringify(written, null, 2) + '\n');
  new Workspace(project).settle(manager);
  fromTarballs(project, manager, tarball);
}

/** One `try it`: a command that answers and ends, or one that stays up while the reader opens a page. */
async function tried(
  name: string,
  said: string,
  step: Step,
  project: string,
  server: Running | undefined,
): Promise<Running | undefined> {
  const comments = said.split('\n').map((line) => line.match(/#\s*(.*)$/)?.[1] ?? '');
  const opened = comments
    .map((comment) => comment.match(/then (open|publish from) (localhost:\d+\S*)/))
    .find((match) => match);

  if (!opened) {
    const since = server?.printed().length ?? 0;
    for (const port of portsIn(said)) await answering(`http://localhost:${port}/`);
    const printed = plain(shell(said, project));
    if (step.try?.contains && !printed.includes(step.try.contains))
      throw new Error(
        `${name}: try it printed no \`${step.try.contains}\`:\n${printed}\n--- the server printed:\n${server?.printed() ?? ''}`,
      );
    await new Promise((wake) => setTimeout(wake, 500));
    printedEvery(
      step.try?.log,
      server?.printed().slice(since) ?? '',
      `${name}: the server`,
    );
    console.log(`${name}: try it answers as printed`);

    return server;
  }

  const running = started(said, project);
  const [, gesture, address] = opened;
  const url = `http://${address}`;
  if (gesture === 'open') {
    await until(
      `${name}: ${url} never answered 200`,
      async () => ((await fetch(url)).status === 200 ? true : undefined),
      running,
    );
    console.log(`${name}: ${url} answers 200`);
  } else {
    const origin = new URL(url).origin;
    await until(
      `${name}: publishing from ${origin} never printed \`${step.try?.output}\``,
      async () => {
        const created = await fetch(`${origin}/api/blog/posts`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ title: 'Hi' }),
        });
        const { id } = (await created.json()) as { id: string };
        await fetch(`${origin}/api/blog/posts/${id}/publish`, { method: 'POST' });
        await new Promise((wake) => setTimeout(wake, 1000));

        return step.try?.output
          .split('\n')
          .every((line) => running.printed().includes(line))
          ? true
          : undefined;
      },
      running,
    );
    console.log(`${name}: publishing from ${origin} prints the line of try it`);
  }

  return running;
}

/** A port the tutorial names must be free, or its commands reach another server than the one it starts. */
async function refusedIfBusy(pages: Map<string, string>): Promise<void> {
  const ports = portsIn([...pages.values()].join('\n'));
  const busy = (
    await Promise.all(
      ports.map(async (port) =>
        (await fetch(`http://localhost:${port}/`).catch(() => undefined))
          ? port
          : undefined,
      ),
    )
  ).filter((port) => port !== undefined);
  if (busy.length)
    throw new Error(
      `Something already answers on ${busy.map((port) => `localhost:${port}`).join(', ')}, which the tutorial's commands name: stop it, then run this again.`,
    );
}

async function walked(
  name: PackageManager['name'],
  tarball: Record<string, string>,
): Promise<void> {
  const agent = agentOf(name);
  const manager = PackageManager.fromAgent(agent);
  const pages = await tutorialPages(
    STEPS,
    JSON.parse(readFileSync(path.join(ROOT, 'packages/cli/package.json'), 'utf8'))
      .version,
  );
  await refusedIfBusy(pages);
  const home = mkdtempSync(path.join(work, `${name}-`));
  const project = path.join(home, PROJECT);
  let server: Running | undefined;
  let start: string | undefined;
  const kept: Running[] = [];

  try {
    let before: string | undefined;
    for (const [file, markdown] of pages) {
      const step = path.basename(file, '.md');
      const where = `${name} × ${step}`;
      const page = pageOf(markdown);
      const stated = JSON.parse(
        readFileSync(path.join(STEPS, step, 'STEP.json'), 'utf8'),
      ) as Step;
      const install = page.install?.[name];

      if (!before) {
        const [create, ...rest] = install!.split(' && ');
        const expected = manager.create([PROJECT, '--blank']);
        if (create !== expected)
          throw new Error(
            `${where}: the page creates the project with \`${create}\`, where this check runs \`${expected}\``,
          );
        execFileSync(
          'node',
          [path.join(ROOT, 'packages/entry/create/dist/bin.js'), PROJECT, '--blank'],
          {
            cwd: home,
            env: { ...process.env, npm_config_user_agent: agent },
            stdio: 'ignore',
          },
        );
        fromTarballs(project, manager, tarball);
        shell(rest.join(' && '), home);
      } else {
        if (install) shell(install, project);
        edited(project, path.join(STEPS, step), before, manager, tarball);
        if (install) fromTarballs(project, manager, tarball);
      }
      console.log(`${where}: installed and edited`);

      start = page.start?.[name] ?? start;
      if (start) {
        stopped(server);
        await gone(server);
        server = started(start, project);
      }

      const said = page.tryIt?.said[name];
      if (said) {
        const running = await tried(where, said, stated, project, server);
        if (running && running !== server) kept.push(running);
        if (said.includes('Ctrl+C')) {
          server = stopped(server);
          start = undefined;
        }
      }
      before = path.join(STEPS, step);
    }
    console.log(`${name}: the tutorial works as printed`);
  } finally {
    stopped(server);
    for (const running of kept) stopped(running);
  }
}

try {
  const store = path.join(work, 'tarballs');
  mkdirSync(store, { recursive: true });
  const tarball = packAll(ROOT, store);
  for (const name of managers) await walked(name, tarball);
} finally {
  if (existsSync(work)) rmSync(work, { recursive: true, force: true });
}
