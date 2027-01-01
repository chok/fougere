import { watch } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { PackageManager } from '@fougere/cli/package-manager';
import { defineNuxtModule } from 'nuxt/kit';

/**
 * `demos/tutorial/steps/*` → `content/tutorial/<step>.md`, at build — the sibling of `demo.ts`.
 *
 * A step is a whole project and a `STEP.json` saying what it grew. What the page shows of it is
 * computed here against the step before: which files are new, changed or moved, and which lines
 * were added. Nothing on the page is a copy of the code, and `demos/tutorial/tests` checks every claim the JSON makes.
 */

interface Step {
  name: string;
  title: string;
  concept: string;
  lede: string;
  todo?: { files: string[]; do: string; doWith?: Record<string, string>; why: string }[];
  try?: { command: string; output: string; notice?: string; log?: string };
  install?: string;
  start?: string;
  links: { title: string; path: string }[];
  next: string;
}

/** What a reader opens: the project's own files, not the tooling around them. */
const shown = (path: string) =>
  path !== 'STEP.json' &&
  !path.endsWith('tsconfig.json') &&
  !path.split('/').some((part) => part.startsWith('.'));

/** A manifest as `fougere new` writes it, each `latest` of a Fougere package pinned to the version released with this site. */
const pinned = (manifest: string, version: string) =>
  manifest.replace(/("@fougere\/[^"]+": )"latest"/g, `$1"${version}"`);

async function filesOf(root: string, version: string): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  const walk = async (here: string) => {
    for (const name of (await readdir(here)).sort()) {
      const path = join(here, name);
      if ((await stat(path)).isDirectory()) await walk(path);
      else if (shown(relative(root, path))) {
        const text = await readFile(path, 'utf8');
        files.set(
          relative(root, path),
          name === 'package.json' ? pinned(text, version) : text,
        );
      }
    }
  };
  await walk(root);

  return files;
}

/** The folders a reader would see empty — every file in them is tooling — written as `fronds/`. */
async function emptyFoldersOf(
  root: string,
  files: Map<string, string>,
): Promise<string[]> {
  const folders: string[] = [];
  const walk = async (here: string) => {
    for (const name of await readdir(here)) {
      const path = join(here, name);
      if (name.startsWith('.') || !(await stat(path)).isDirectory()) continue;
      folders.push(relative(root, path));
      await walk(path);
    }
  };
  await walk(root);

  return folders
    .filter((folder) => ![...files.keys()].some((file) => file.startsWith(`${folder}/`)))
    .map((folder) => `${folder}/`);
}

/** The lines of `after` absent from `before`, a line that only gained its trailing comma aside. */
function addedLines(before: string[], after: string[]): Set<number> {
  const same = (i: number, j: number) =>
    before[i]!.replace(/,$/, '') === after[j]!.replace(/,$/, '');
  const table = before.map(() => after.map(() => 0));
  const at = (i: number, j: number) =>
    i < before.length && j < after.length ? table[i]![j]! : 0;
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      table[i]![j] = same(i, j)
        ? at(i + 1, j + 1) + 1
        : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const added = new Set<number>();
  let i = 0;
  let j = 0;
  while (j < after.length) {
    if (i < before.length && same(i, j)) {
      i++;
      j++;
    } else if (i < before.length && at(i + 1, j) >= at(i, j + 1)) {
      i++;
    } else {
      added.add(j++);
    }
  }

  return added;
}

/** What the project's manifest gained since the step before, as the command that adds it. */
function installOf(
  files: Map<string, string>,
  previous: Map<string, string>,
): string | undefined {
  const manifest = (from: Map<string, string>) =>
    JSON.parse(from.get('package.json') ?? '{}') as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
  const gained = (kind: 'dependencies' | 'devDependencies') =>
    Object.keys(manifest(files)[kind] ?? {}).filter(
      (name) => !(name in (manifest(previous)[kind] ?? {})),
    );
  const commands = [
    gained('dependencies').length
      ? `npm install ${gained('dependencies').join(' ')}`
      : '',
    gained('devDependencies').length
      ? `npm install -D ${gained('devDependencies').join(' ')}`
      : '',
  ].filter(Boolean);

  return commands.length ? commands.join(' && ') : undefined;
}

const linesOf = (text: string) => text.replace(/\n$/, '').split('\n');

/** The order a reader meets a project in: what a thing is, what it does, then how it runs. */
const RANK = ['/entities/', '/handlers/', '/services/', '/pages/', 'fougere.config.ts'];
const rank = (path: string) => {
  const at = RANK.findIndex((part) => path.includes(part));

  return at === -1 ? RANK.length : at;
};
const byReading = (one: string, other: string) =>
  rank(one) - rank(other) || one.localeCompare(other);

function pageOf(
  index: number,
  slug: string,
  step: Step,
  files: Map<string, string>,
  previous: Map<string, string>,
  empty: string[],
  server: string | undefined,
) {
  const gone = [...previous.keys()].filter((path) => !files.has(path));
  const stateOf = (path: string) => {
    if (index === 0) return 'new';
    if (!previous.has(path)) {
      const name = path.split('/').pop();

      return gone.some((old) => old.split('/').pop() === name) ? 'moved' : 'new';
    }

    return previous.get(path) === files.get(path) ? '' : 'changed';
  };

  // Every file a reader may open, the ones this step touched among them.
  const readable = [...files.keys()];
  const install = step.install ?? (index === 0 ? undefined : installOf(files, previous));
  const code = readable.sort(byReading).map((path) => {
    const lines = linesOf(files.get(path)!);
    const added =
      index === 0 || !previous.has(path)
        ? new Set<number>()
        : addedLines(linesOf(previous.get(path)!), lines);

    return {
      path,
      state: stateOf(path),
      lines: lines.map((text, at) => ({ text, added: added.has(at) })),
    };
  });

  const data = {
    title: step.title.replace(/\*/g, ''),
    description: step.lede,
    step: index,
    name: step.name,
    concept: step.concept,
    lede: step.lede,
    todo: step.todo ?? [],
    heading: step.title,
    files: [
      ...[...files.keys()]
        .sort(byReading)
        .map((path) => ({ path, state: stateOf(path) })),
      ...empty.map((path) => ({ path, state: '' })),
    ],
    code,
    ...(step.try
      ? {
          tryIt: {
            command: step.try.command,
            said: saidIn(step.try.command),
            output: step.try.output,
            ...(step.try.notice ? { notice: step.try.notice } : {}),
            ...(step.try.log && server
              ? { log: step.try.log, printedBy: saidIn(server) }
              : {}),
          },
        }
      : {}),
    ...(install ? { install: saidIn(install) } : {}),
    ...(step.start ? { start: saidIn(step.start) } : {}),
    links: step.links,
    next: step.next,
    slug,
  };
  const head = Object.entries(data).map(
    ([key, value]) => `${key}: ${JSON.stringify(value)}`,
  );

  return ['---', ...head, '---', ''].join('\n');
}

/** The command of "try it" in each package manager's words, one gesture of a `&&` chain at a time. */
function saidIn(command: string): Record<string, string> {
  const sayLine = (manager: PackageManager, text: string) => {
    const [, line = '', comment = ''] = text.match(/^(.*?)(\s+#.*)?$/) ?? [];

    return (
      line
        .split(' && ')
        .map((part) => manager.commandFor(part.trim()))
        .join(' && ') + comment
    );
  };
  const say = (manager: PackageManager) =>
    command
      .split('\n')
      .map((text) => sayLine(manager, text))
      .join('\n');

  return Object.fromEntries(
    PackageManager.names.map((name) => [name, say(new PackageManager(name))]),
  );
}

/** Every page of the tutorial, by file name, as a reader sees it. */
export async function tutorialPages(
  steps: string,
  version: string,
): Promise<Map<string, string>> {
  const names = (await readdir(steps)).filter((name) => !name.startsWith('.')).sort();
  const written = new Map<string, string>();
  let previous = new Map<string, string>();
  let server: string | undefined;
  for (const [index, name] of names.entries()) {
    const root = join(steps, name);
    const step = JSON.parse(await readFile(join(root, 'STEP.json'), 'utf8')) as Step;
    const unknown = (step.todo ?? [])
      .flatMap((task) => Object.keys(task.doWith ?? {}))
      .filter((key) => !(PackageManager.names as readonly string[]).includes(key));
    if (unknown.length)
      throw new Error(
        `${name}/STEP.json: doWith names ${unknown.join(', ')}, not a package manager (${PackageManager.names.join(', ')})`,
      );
    const files = await filesOf(root, version);
    server = step.start ?? server;
    written.set(
      `${name}.md`,
      pageOf(
        index,
        name,
        step,
        files,
        previous,
        await emptyFoldersOf(root, files),
        server,
      ),
    );
    previous = files;
  }

  return written;
}

export default defineNuxtModule({
  meta: { name: 'tutorial' },
  async setup(_options, nuxt) {
    const repository = join(nuxt.options.rootDir, '..', '..', '..');
    const steps = join(repository, 'demos', 'tutorial', 'steps');
    const { version } = JSON.parse(
      await readFile(join(repository, 'packages', 'cli', 'package.json'), 'utf8'),
    ) as { version: string };
    const pages = join(nuxt.options.rootDir, 'content', 'tutorial');

    const project = async () => {
      const written = await tutorialPages(steps, version);
      await rm(pages, { recursive: true, force: true });
      await mkdir(pages, { recursive: true });
      for (const [file, page] of written) await writeFile(join(pages, file), page);

      return written.size;
    };

    console.info(`[tutorial] ${await project()} steps projected into content/tutorial`);
    if (!nuxt.options.dev) return;

    let projecting = Promise.resolve(0);
    const watcher = watch(steps, { recursive: true }, () => {
      projecting = projecting.then(project).catch((error: Error) => {
        console.error(`[tutorial] ${error.message}`);

        return 0;
      });
    });
    nuxt.hook('close', () => watcher.close());
  },
});
