import { join } from 'node:path';
import { createJiti } from 'jiti';
import { resolveConventions, type Conventions, type FougereConfig } from '@fougere/core';
import { JITI_OPTIONS, appNameOf, configFileNear, frondAliases, loadNearestConfig, refuseUnknownApps, setModuleLoader } from '@fougere/core/node';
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
    const root = options.rootFrom(directory);
    NuxtProject.loadModulesWith();
    const overrides = options.config;
    const config: FougereConfig = { ...await loadNearestConfig(directory), ...overrides };
    refuseUnknownApps(config, root);

    const conventions = resolveConventions(config.conventions);
    const aliases = await frondAliases(root, conventions);
    NuxtProject.loadModulesWith(aliases);

    return new NuxtProject(
      root, appNameOf(root, directory), config, overrides, configFileNear(directory), conventions, aliases,
      await ProjectFronds.in(root, conventions),
    );
  }

  /** The config file, or where one would be written. */
  get expectedConfigFile(): string {
    return this.configFile ?? join(this.root, NuxtProject.CONFIG);
  }

  private static loadModulesWith(alias: Record<string, string> = {}): void {
    const jiti = createJiti(import.meta.url, { ...JITI_OPTIONS, alias });
    setModuleLoader((filePath) => jiti.import(filePath) as Promise<Record<string, unknown>>);
  }
}
