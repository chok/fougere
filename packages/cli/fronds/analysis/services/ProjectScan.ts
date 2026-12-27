import { resolve } from 'node:path';
import { FrondTree } from '@fougere/core';
import { loadConfig, projectRootOf } from '@fougere/core/node';
import { scanProject } from '@fougere/compiler';
import { Registry } from '@fougere/registry';
import type { ScannedProject } from '../../../src/ScannedProject.js';
import { ProjectLoader } from '../../../src/ProjectLoader.js';

/** Read a target project without booting it — what every analysis command needs first. */
export default class ProjectScan {
  /** Scan the project at `root`, relative to where the command was invoked — the one around it when absent. */
  async at(root?: string): Promise<ScannedProject> {
    const target = root ? resolve(root) : projectRootOf(process.cwd());
    const conventions = await ProjectLoader.install(target, { from: import.meta.url });
    const config = await loadConfig(target);
    const scanned = await scanProject(target, undefined, conventions);

    Registry.install((scanned.vocabulary ?? []).map(({ term }) => term));

    return { config, ...scanned, source: scanned.fronds, fronds: FrondTree.nested(scanned.fronds, config.fronds) };
  }
}
