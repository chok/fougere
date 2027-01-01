import { FrondTree, InstalledTerms } from '@fougere/core';
import { Project } from '@fougere/core/node';
import { scanProject } from '@fougere/compiler';
import type { ScannedProject } from '../../../src/ScannedProject.js';
import { ProjectLoader } from '../../../src/ProjectLoader.js';

/** Read a target project without booting it — what every analysis command needs first. */
export default class ProjectScan {
  /** Scan the project at `root`, relative to where the command was invoked — the one around it when absent. */
  async at(root?: string): Promise<ScannedProject> {
    const project = root ? new Project(root) : Project.around(process.cwd());
    const conventions = await ProjectLoader.install(project.root, {
      from: import.meta.url,
    });
    const config = await project.config();
    const scanned = await scanProject(project.root, undefined, conventions);

    InstalledTerms.install((scanned.vocabulary ?? []).map(({ term }) => term));

    return {
      config,
      ...scanned,
      source: scanned.fronds,
      fronds: FrondTree.nested(scanned.fronds, config.fronds),
    };
  }
}
