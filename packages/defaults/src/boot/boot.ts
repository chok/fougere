import {
  migrating,
  type App,
  type CreateAppOptions,
  type FougereConfig,
} from '@fougere/core';
import { Project } from '@fougere/core/node';
import type { ResolvedStorage } from '../storage/ResolvedStorage.js';
import { resolveStorage } from '../storage/resolveStorage.js';
import { ProjectBoot, type BootOptions } from './ProjectBoot.js';
import { ProjectFronds } from './ProjectFronds.js';

export interface BootAppOptions extends Pick<BootOptions, 'process' | 'built'> {
  /**
   * The app this boot is, by its directory under `apps/`, when it is no process; absent, the one it runs from.
   * Ex: `new Project(root).appAt(import.meta.dirname)`.
   */
  app?: string;
  /**
   * What this app takes on beyond its fronds; a member with the same name replaces the framework's.
   * Ex: `observability()`.
   */
  extensions?: CreateAppOptions['extensions'];
  /**
   * This process writes its own schema at boot, for a database born with it.
   * Ex: `path: ':memory:'`.
   */
  migrates?: boolean;
}

/** Boots the app at `root` the conventional way. */
export async function bootApp(
  root: string,
  {
    migrates,
    extensions = [],
    app = Project.around(process.cwd()).appAt(process.cwd()),
    ...options
  }: BootAppOptions = {},
): Promise<App> {
  let storage: ResolvedStorage | undefined;

  return boot({
    ...options,
    root,
    app,
    storage: ({ sources }) => (storage = resolveStorage(sources, root)),
    extensions: [
      ...(migrates ? [migrating((booted) => storage?.migrate?.(booted))] : []),
      ...extensions,
    ],
  });
}

/** Boot a Fougere app from fougere.config.ts, its data layer handed in. */
export function boot(options: BootOptions): Promise<App> {
  return new ProjectBoot(options).run();
}

/** The fronds and the vocabulary a project boots from: the `fronds.ts` it wrote, or the one the scan writes. */
export function appOptionsOf(
  root: string,
  {
    only,
    conventions,
  }: { only?: readonly string[]; conventions?: FougereConfig['conventions'] } = {},
): Promise<Required<Pick<CreateAppOptions, 'fronds' | 'vocabulary'>>> {
  return new ProjectFronds(root, conventions).read(only);
}
