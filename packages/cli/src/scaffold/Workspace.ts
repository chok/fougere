import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Conventions } from '@fougere/core';
import { CliPackage } from '../CliPackage.js';
import { Manifest } from './Manifest.js';
import { PackageManager } from './PackageManager.js';

/** The root of a project: its `package.json`, and what its package manager reads beside it. */
export class Workspace {
  readonly manifest: Manifest;

  constructor(readonly directory: string) {
    this.manifest = new Manifest(directory);
  }

  /** The apps are its members, so they install one `@fougere/core` with the root. */
  holdApps(): void {
    this.manifest.change((content) => {
      content.workspaces ??= ['apps/*'];
    });
  }

  /** Whether its `@fougere/*` packages are those of a checkout. */
  isLinked(): boolean {
    const { dependencies = {} } = this.manifest.read();

    return dependencies['@fougere/core']?.startsWith('link:') === true;
  }

  /** Lets pnpm see the apps, whose list is not in `package.json`; what the file says already stays. */
  admitApps(manager: PackageManager): void {
    const path = join(this.directory, 'pnpm-workspace.yaml');
    if (manager.name !== 'pnpm') return;
    const text = existsSync(path) ? readFileSync(path, 'utf8') : '';
    if (/^\s*-\s*['"]?apps\/\*/m.test(text)) return;
    writeFileSync(
      path,
      /^packages:/m.test(text)
        ? text.replace(/^packages:.*$/m, (line) => `${line}\n  - apps/*`)
        : `packages:\n  - apps/*\n\n${text}`,
    );
  }

  /** One script per app, and `dev` for the first; with no app, `dev` runs the fronds. */
  addScripts(apps: readonly string[], manager: PackageManager): void {
    const [first] = apps;
    const main =
      first === undefined
        ? { dev: 'fougere dev', build: 'fougere build' }
        : { dev: manager.inApp(first, 'dev'), build: manager.inEveryApp('build') };

    this.manifest.change((content) => {
      content.scripts = {
        ...main,
        ...Object.fromEntries(
          apps.map((app) => [`dev:${app}`, manager.inApp(app, 'dev')]),
        ),
        ...content.scripts,
      };
    });
  }

  /** Every `package.json` of the project. */
  manifests(): Manifest[] {
    const members = ['apps', Conventions.default.fronds]
      .map((kind) => join(this.directory, kind))
      .filter((directory) => existsSync(directory))
      .flatMap((directory) =>
        readdirSync(directory, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => new Manifest(join(directory, entry.name))),
      );

    return [this.manifest, ...members].filter((manifest) => manifest.exists());
  }

  /** Gives every `@fougere/*` package the version that wrote the project. */
  pinVersions(): void {
    for (const manifest of this.manifests()) {
      manifest.changeRanges((name, range) =>
        name.startsWith('@fougere/') && range === 'latest'
          ? CliPackage.version
          : undefined,
      );
    }
  }

  /** Writes what the package manager reads: the members, which builds may run, and that a package is added at its exact version. */
  settle(manager: PackageManager): void {
    const builds = Object.entries(PackageManager.builds);
    this.manifest.change((content) => {
      if (manager.version) content.packageManager = `${manager.name}@${manager.version}`;
      if (manager.name === 'bun')
        content.trustedDependencies = builds
          .filter(([, isAllowed]) => isAllowed)
          .map(([name]) => name);
      if (manager.name === 'yarn')
        content.dependenciesMeta = Object.fromEntries(
          builds
            .filter(([, isAllowed]) => !isAllowed)
            .map(([name]) => [name, { built: false }]),
        );
    });

    const { file, lines } = this.settingsOf(manager);
    if (manager.name === 'yarn' && existsSync(join(this.directory, file))) return;
    writeFileSync(join(this.directory, file), `${lines.join('\n')}\n`);
  }

  private settingsOf({ name }: PackageManager): { file: string; lines: string[] } {
    switch (name) {
      case 'npm':
        return { file: '.npmrc', lines: ['save-exact=true'] };
      case 'bun':
        return { file: 'bunfig.toml', lines: ['[install]', 'exact = true'] };
      case 'yarn':
        return {
          file: '.yarnrc.yml',
          lines: ['nodeLinker: node-modules', 'defaultSemverRangePrefix: ""'],
        };
      case 'pnpm':
        return {
          file: 'pnpm-workspace.yaml',
          lines: [
            ...(this.manifest.read().workspaces ? ['packages:', '  - apps/*', ''] : []),
            'saveExact: true',
            'allowBuilds:',
            ...Object.entries(PackageManager.builds).map(
              ([dependency, isAllowed]) => `  ${dependency}: ${isAllowed}`,
            ),
          ],
        };
    }
  }
}
