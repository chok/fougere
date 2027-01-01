import { join } from 'node:path';
import {
  BootError,
  bootRefusals,
  type CreateAppOptions,
  type FougereConfig,
  InstalledTerms,
  type Reason,
  Topology,
} from '@fougere/core';
import { Project, ConfigModules } from '@fougere/core/node';
import { SourceEntry } from '../storage/SourceEntry.js';
import { storageUnopened } from '../storage/resolveStorage.js';
import { ProcessOptions } from './ProcessOptions.js';
import { ProjectModules } from './ProjectModules.js';

type Read = Required<Pick<CreateAppOptions, 'fronds'>> &
  Pick<CreateAppOptions, 'vocabulary'>;

/** Why the project at `root` would not start, its fronds all in one process and no source opened. */
export function refusalsOf(
  root: string,
  config: FougereConfig,
  read: Read,
): Promise<readonly Reason[]> {
  return InstalledTerms.installFor(read.vocabulary ?? [], () =>
    reasonsOf(root, config, read),
  );
}

async function reasonsOf(
  root: string,
  config: FougereConfig,
  { fronds, vocabulary }: Read,
): Promise<readonly Reason[]> {
  const directories = [
    root,
    ...new Project(root).apps.map((app) => join(root, 'apps', app)),
  ];
  const ofSources = Object.entries(config.sources ?? {}).flatMap(([name, entry]) =>
    new SourceEntry(name, entry).refusals(directories),
  );
  try {
    const fromConfig = await new ConfigModules(
      config.fronds,
      new ProjectModules(root).load,
    ).fronds();
    const all = [...fronds, ...fromConfig];
    const elsewhere = Object.entries(new Topology(config).addresses()).filter(
      ([name]) => !all.some((frond) => frond.name === name),
    );

    return [
      ...ofSources,
      ...(await bootRefusals(
        new ProcessOptions({
          config,
          placement: {
            remotes: Object.fromEntries(elsewhere),
            platform: config.platform ?? [],
          },
          fronds: all,
          vocabulary,
          remoteTransport: () => () =>
            Promise.reject(new Error('Nothing is called while a project is checked.')),
          storage: storageUnopened(config.sources),
        }).all,
      )),
    ];
  } catch (cause) {
    if (cause instanceof BootError) return [...ofSources, ...cause.reasons];
    throw cause;
  }
}
