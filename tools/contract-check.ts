/**
 * What the core understands of every project the repository ships, compared with what it understood when the file
 * under `tools/contract/` was written: `pnpm contract:check` reports each project that moved, `--write` writes them.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const repository = path.resolve(import.meta.dirname, '..');
const snapshot = path.join(import.meta.dirname, 'contract', 'snapshot.ts');
const written = path.join(import.meta.dirname, 'contract');
const scratch = mkdtempSync(path.join(tmpdir(), 'fougere-contract-'));

const FIXTURES = ['compiler', 'testing', 'defaults', 'calls', 'log', 'observability'].map((name) => `packages/${name}/tests`);

const write = process.argv.includes('--write');
const named = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
const projects = projectsOf().filter((project) => named.length === 0 || named.some((name) => project.includes(name)));
const moved: string[] = [];
const failed: [string, string][] = [];

for (const project of projects) {
  const file = path.join(written, `${project}.json`);
  const answered = path.join(scratch, `${project.replaceAll('/', '__')}.json`);
  const run = spawnSync(process.execPath, [snapshot, '.', answered], {
    cwd: path.join(repository, project),
    encoding: 'utf8',
    env: { ...process.env, FOUGERE_LOG_LEVEL: 'error' },
  });

  if (run.status !== 0 || !existsSync(answered)) {
    console.log(`${project.padEnd(56)} FAIL`);
    failed.push([project, `${run.stdout}\n${run.stderr}`.trim().split('\n').slice(-6).join('\n    ')]);
    continue;
  }

  const now = readFileSync(answered, 'utf8');
  const before = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
  if (write) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, now);
    console.log(`${project.padEnd(56)} ${before === now ? 'same' : 'written'}`);
  } else if (before === now) {
    console.log(`${project.padEnd(56)} same`);
  } else {
    console.log(`${project.padEnd(56)} MOVED  diff ${path.relative(repository, file)} ${answered}`);
    moved.push(project);
  }
}

for (const [project, output] of failed) console.log(`\n${project}\n    ${output}`);
if (moved.length > 0) console.log(`\n${moved.length} project(s) moved: read each diff, then \`pnpm contract:check --write\`.`);
process.exit(failed.length > 0 || moved.length > 0 ? 1 : 0);

/**
 * A project is a directory holding `fronds/`, a `fronds.ts` or a config file: what the repository ships, and the
 * fixtures of the packages below, each written for one form. Core's are left out: they import its sources, a second core.
 */
function projectsOf(): string[] {
  const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'demos', 'site', ...FIXTURES], { cwd: repository, encoding: 'utf8' }).split('\n');
  const roots = tracked.flatMap((file) => {
    const fronds = file.match(/^(.*?)\/fronds\//);
    if (fronds) return [fronds[1]!];
    const stated = file.match(/^(.*)\/(?:fronds\.ts|fougere\.config\.ts)$/);

    return stated ? [stated[1]!] : [];
  });

  return [...new Set(roots)].filter((root) => !root.includes('/fronds/') && existsSync(path.join(repository, root))).sort();
}
