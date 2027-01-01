import { join } from 'node:path';
import { Project, REMOTES } from '@fougere/core/node';
import { HostCard } from '../../../src/sync/HostCard.js';
import { SyncedFrond } from '../../../src/sync/SyncedFrond.js';

export default class SyncHandler {
  /** Copy the contract of a running frond. */
  async execute(input: {
    frond: string;
    from: string;
  }): Promise<{ path: string; entities: string[]; removed: string[] }> {
    HostCard.assertName('frond', input.frond);
    const host = await HostCard.read(input.from);
    const frond = host.frond(input.frond);

    const project = Project.around(process.cwd());
    const { dirs } = await project.conventions();
    const directory = join(project.root, REMOTES, input.frond);

    return {
      path: directory,
      ...new SyncedFrond(directory, host.url, dirs).write(frond),
    };
  }
}
