import { join } from 'node:path';
import { createJiti } from 'jiti';
import { Conventions, type FougereConfig } from '@fougere/core';
import { JITI_OPTIONS, Project, ConfigFile, ProjectFile } from '@fougere/core/node';
import type { ModuleOptions } from './ModuleOptions.js';
import { ProjectFronds } from './ProjectFronds.js';

/** The Fougere project around a Nuxt app, read once each time Nuxt starts. */
export class NuxtProject {
  private static readonly CONFIG = 'fougere.config.ts';

  private constructor(
    readonly root: string,
    /** The app Nuxt runs, by its directory under `apps/`. */
    readonly app: string | undefined,
    /** What `fougere.config.ts` says, under what `nuxt.config` does. */
    readonly config: FougereConfig,
    /** What `nuxt.config` says of it. */
    readonly overrides: Partial<FougereConfig>,
    readonly configFile: string | undefined,
    readonly conventions: Conventions,
    /** The directory each `@fronds/<name>` stands for. */
    readonly aliases: Record<string, string>,
    readonly fronds: ProjectFronds,
  ) {}

  static async around(directory: string, options: ModuleOptions): Promise<NuxtProject> {
    const project = new Project(options.rootFrom(directory));
    const configFile = ConfigFile.near(directory);
    NuxtProject.loadModulesWith();
    const overrides = options.config;
    const config: FougereConfig = { ...(await configFile?.load()), ...overrides };
    project.refuseUnknownApps(config);

    const conventions = new Conventions(config.conventions);
    const aliases = await project.aliases(conventions);
    NuxtProject.loadModulesWith(aliases);

    return new NuxtProject(
      project.root,
      project.appAt(directory),
      config,
      overrides,
      configFile?.path,
      conventions,
      aliases,
      await ProjectFronds.in(project.root, conventions),
    );
  }

  /** The config file, or where one would be written. */
  get expectedConfigFile(): string {
    return this.configFile ?? join(this.root, NuxtProject.CONFIG);
  }

  private static loadModulesWith(alias: Record<string, string> = {}): void {
    const jiti = createJiti(import.meta.url, { ...JITI_OPTIONS, alias });
    ProjectFile.loader = (filePath) => jiti.import(filePath);
  }
}
