import { join } from 'node:path';
import { BootError, bootRefusals, Topology, type CreateAppOptions, type FougereConfig, type Reason } from '@fougere/core';
import { appsIn, configModules } from '@fougere/core/node';
import { Registry } from '@fougere/registry';
import { SourceEntry } from '../storage/SourceEntry.js';
import { storageUnopened } from '../storage/resolveStorage.js';
import { ProcessOptions } from './ProcessOptions.js';
import { ProjectModules } from './ProjectModules.js';

type Read = Required<Pick<CreateAppOptions, 'fronds'>> & Pick<CreateAppOptions, 'vocabulary'>;

/** Why the project at `root` would not start, its fronds all in one process and no source opened. */
export function refusalsOf(root: string, config: FougereConfig, read: Read): Promise<readonly Reason[]> {
  return Registry.installFor(read.vocabulary ?? [], () => reasonsOf(root, config, read));
}

async function reasonsOf(root: string, config: FougereConfig, { fronds, vocabulary }: Read): Promise<readonly Reason[]> {
  const directories = [root, ...appsIn(root).map((app) => join(root, 'apps', app))];
  const ofSources = Object.entries(config.sources ?? {}).flatMap(([name, entry]) => new SourceEntry(name, entry).refusals(directories));
  try {
    const fromConfig = await configModules(config.fronds, new ProjectModules(root).load);
    const all = [...fronds, ...fromConfig.fronds];
    const elsewhere = Object.entries(Topology.of(config).addresses()).filter(([name]) => !all.some((frond) => frond.name === name));

    return [...ofSources, ...await bootRefusals(new ProcessOptions({
      config,
      placement: { remotes: Object.fromEntries(elsewhere), platform: config.platform ?? [] },
      fronds: all,
      vocabulary,
      remoteTransport: () => () => Promise.reject(new Error('Nothing is called while a project is checked.')),
      storage: storageUnopened(config.sources),
    }).all)];
  } catch (cause) {
    if (cause instanceof BootError) return [...ofSources, ...cause.reasons];
    throw cause;
  }
}
