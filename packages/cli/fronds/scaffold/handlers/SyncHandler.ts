import { join } from 'node:path';
import { resolveConventions } from '@fougere/core';
import { loadConfig, projectRootOf, REMOTES } from '@fougere/core/node';
import { HostCard } from '../../../src/sync/HostCard.js';
import { SyncedFrond } from '../../../src/sync/SyncedFrond.js';

export default class SyncHandler {
  /** Copy the contract of a running frond. */
  async execute(input: { frond: string; from: string }): Promise<{ path: string; entities: string[]; removed: string[] }> {
    HostCard.assertName('frond', input.frond);
    const host = await HostCard.read(input.from);
    const frond = host.frond(input.frond);

    const root = projectRootOf(process.cwd());
    const { dirs } = resolveConventions((await loadConfig(root)).conventions);
    const directory = join(root, REMOTES, input.frond);

    return { path: directory, ...new SyncedFrond(directory, host.url, dirs).write(frond) };
  }
}
