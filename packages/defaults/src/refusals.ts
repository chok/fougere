import { bootRefusals, BootError, Topology, type CreateAppOptions, type FougereConfig, type Reason } from '@fougere/core';
import { configModules } from '@fougere/core/node';
import { fromProject } from './boot.js';
import { layerOf, storageUnopened } from './storage/ResolvedStorage.js';

/** Why the project at `root` would not start, its fronds all in one process and no source opened. */
export async function refusalsOf(root: string, config: FougereConfig, read: Required<Pick<CreateAppOptions, 'fronds'>> & Pick<CreateAppOptions, 'vocabulary'>): Promise<readonly Reason[]> {
  try {
    const { fronds } = await configModules(config.fronds, fromProject(root));
    const all = [...read.fronds, ...fronds];
    const elsewhere = Object.entries(Topology.of(config).addresses()).filter(([name]) => !all.some((frond) => frond.name === name));

    return await bootRefusals({
      ...layerOf(storageUnopened(config.sources)),
      fronds: all,
      vocabulary: read.vocabulary,
      remotes: Object.fromEntries(elsewhere),
      remoteTransport: () => () => Promise.reject(new Error('Nothing is called while a project is checked.')),
      under: config.fronds,
      ports: config.ports,
      conventions: config.conventions,
      protocols: config.protocols,
      state: config.state,
      extensions: config.platform,
    });
  } catch (cause) {
    if (cause instanceof BootError) return cause.reasons;
    throw cause;
  }
}
