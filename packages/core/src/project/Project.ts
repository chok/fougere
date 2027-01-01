import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { ConfigEntry } from '../ConfigEntry.js';
import { ConfigFile } from '../config/ConfigFile.js';
import { Conventions } from '../config/Conventions.js';
import type { FougereConfig } from '../config/FougereConfig.js';
import { FrondDirectories } from './FrondDirectories.js';

/**
 * A project on the disk: the directory that holds the fronds, or a config file.
 * Ex: `Project.around('/shop/apps/web').root` is `/shop`.
 */
export class Project {
  private static readonly APPS = 'apps';

  private static readonly FRONDS_FILES = [
    'fronds.ts',
    'fronds.mts',
    'fronds.js',
    'fronds.mjs',
  ];

  readonly root: string;

  constructor(root: string) {
    this.root = resolve(root);
  }

  /** The project a directory belongs to, or that directory when there is none above it. */
  static around(directory: string): Project {
    const above = Project.upFrom(directory);

    return (
      above.find((project) => project.hasFronds()) ??
      above.find((project) => project.configFile) ??
      new Project(directory)
    );
  }

  exists(): boolean {
    return this.hasFronds() || this.configFile !== undefined;
  }

  /** What its `package.json` says, or the name of its directory. */
  get name(): string {
    const manifest = join(this.root, 'package.json');
    const { name } = existsSync(manifest)
      ? (JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string })
      : {};

    return name ?? basename(this.root);
  }

  get configFile(): ConfigFile | undefined {
    return ConfigFile.in(this.root);
  }

  /** The `fronds.ts` written by hand, booted with no scan. */
  get frondsFile(): string | undefined {
    return Project.FRONDS_FILES.map((name) => resolve(this.root, name)).find((path) =>
      existsSync(path),
    );
  }

  /** Empty when the project has no config file. */
  async config(options?: { fresh?: boolean }): Promise<FougereConfig> {
    return (await this.configFile?.load(options)) ?? {};
  }

  /** The names it uses, changed or not. */
  async conventions(): Promise<Conventions> {
    return new Conventions((await this.config()).conventions);
  }

  /** The directories under `apps/`. */
  get apps(): string[] {
    const directory = join(this.root, Project.APPS);
    if (!existsSync(directory)) return [];

    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  }

  /**
   * The app a directory sits in.
   * Ex: `web` for `/shop/apps/web/src`.
   */
  appAt(directory: string): string | undefined {
    const path = relative(join(this.root, Project.APPS), directory);
    if (path === '' || path.startsWith('..')) return undefined;

    return path.split(sep)[0];
  }

  refuseUnknownApps({ apps = {} }: Pick<FougereConfig, 'apps'>): void {
    const names = this.apps;
    const unknown = Object.keys(apps).find((name) => !names.includes(name));
    if (unknown === undefined) return;

    new ConfigEntry(`apps.${unknown}`).refuse(
      'app-unknown',
      `apps.${unknown} names no directory under ${Project.APPS}/. ` +
        `The project has ${names.map((name) => `'${name}'`).join(', ') || 'none'}.`,
    );
  }

  frondDirectories(conventions = Conventions.default): FrondDirectories {
    return new FrondDirectories(this.root, conventions);
  }

  /** The directory each `@fronds/<name>` stands for. */
  aliases(conventions?: Conventions): Promise<Record<string, string>> {
    return this.frondDirectories(conventions).aliases();
  }

  private hasFronds(): boolean {
    return existsSync(join(this.root, Conventions.default.fronds));
  }

  private static upFrom(directory: string): Project[] {
    const project = new Project(directory);
    const above = dirname(project.root);

    return above === project.root ? [project] : [project, ...Project.upFrom(above)];
  }
}
