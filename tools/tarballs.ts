import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type { PackageManager } from '../packages/cli/src/scaffold/PackageManager.ts';

/** A package this repo publishes, and where it sits. */
interface Publishable {
  name: string;
  dir: string;
}

/** A package is packed when it publishes — the derivation `publish-check` also makes. */
const publishable = (dir: string, found: Publishable[] = []): Publishable[] => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (
      e.name === 'node_modules' ||
      e.name.startsWith('.') ||
      e.name === 'templates' ||
      e.name === 'tests'
    )
      continue;
    if (e.isDirectory()) publishable(path.join(dir, e.name), found);
    else if (e.name === 'package.json') {
      const pkg = JSON.parse(readFileSync(path.join(dir, e.name), 'utf8'));
      if (pkg.name && pkg.private !== true) found.push({ name: pkg.name, dir });
    }
  }

  return found;
};

/** Every package of `packages/` packed into `store`, its tarball by package name. */
export function packAll(root: string, store: string): Record<string, string> {
  const pkgs = publishable(path.join(root, 'packages'));
  console.log(`packing ${pkgs.length} packages`);
  const tarball: Record<string, string> = {};
  for (const { name, dir } of pkgs) {
    const packed = execFileSync('pnpm', ['pack', '--pack-destination', store], {
      cwd: dir,
      encoding: 'utf8',
    });
    tarball[name] = packed.trim().split('\n').at(-1)!;
  }

  return tarball;
}

/** A pnpm override does not reach a peer: named at the root, the compiler `@fougere/nuxt` asks for is this commit's. */
function stateCompiler(root: string, specs: Record<string, string>): void {
  const pkg = JSON.parse(readFileSync(root, 'utf8')) as Record<
    string,
    Record<string, string> | undefined
  >;
  if (pkg.dependencies?.['@fougere/compiler']) return;
  pkg.devDependencies = {
    ...pkg.devDependencies,
    '@fougere/compiler': specs['@fougere/compiler']!,
  };
  writeFileSync(root, JSON.stringify(pkg, null, 2) + '\n');
}

/**
 * Every `@fougere/*` the project names, pointed at this commit's tarball — directly, and as an override
 * for the packages that name each other. npm refuses an override that disagrees with a direct dependency,
 * so both say the same `file:`.
 */
export function fromTarballs(
  app: string,
  manager: PackageManager,
  tarball: Record<string, string>,
): void {
  const apps = path.join(app, 'apps');
  const manifests = [
    path.join(app, 'package.json'),
    ...(existsSync(apps)
      ? readdirSync(apps).map((dir) => path.join(apps, dir, 'package.json'))
      : []),
  ];
  for (const file of manifests.filter((candidate) => existsSync(candidate))) {
    const pkg = JSON.parse(readFileSync(file, 'utf8')) as Record<
      string,
      Record<string, string> | undefined
    >;
    for (const list of ['dependencies', 'devDependencies'] as const) {
      for (const name of Object.keys(pkg[list] ?? {}))
        if (tarball[name]) pkg[list]![name] = `file:${tarball[name]}`;
    }
    writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
  }

  const specs = Object.fromEntries(
    Object.entries(tarball).map(([name, file]) => [name, `file:${file}`]),
  );
  if (manager.name === 'pnpm') {
    const workspace = path.join(app, 'pnpm-workspace.yaml');
    const lines = Object.entries(specs)
      .map(([name, spec]) => `  '${name}': ${spec}`)
      .join('\n');
    const kept = existsSync(workspace)
      ? readFileSync(workspace, 'utf8').replace(/\noverrides:\n(?: {2}.*\n?)*/, '\n')
      : '';
    writeFileSync(workspace, kept);
    appendFileSync(workspace, `\noverrides:\n${lines}\n`);
    stateCompiler(path.join(app, 'package.json'), specs);

    return;
  }
  const root = path.join(app, 'package.json');
  const pkg = JSON.parse(readFileSync(root, 'utf8')) as Record<string, unknown>;
  pkg[manager.name === 'yarn' ? 'resolutions' : 'overrides'] = specs;
  writeFileSync(root, JSON.stringify(pkg, null, 2) + '\n');
}
