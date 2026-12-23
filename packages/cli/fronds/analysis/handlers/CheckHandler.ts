import type { Diagnostic } from '@fougere/core';
import { ProjectCheck } from '../../../src/check/ProjectCheck.js';
import ProjectScan from '../services/ProjectScan.js';

export interface CheckResult {
  fronds: number;
  handlers: number;
  findings: Diagnostic[];
}

/** What does not hold in this app — derived from its declarations, not from tests. */
export default class CheckHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Report what does not hold in the project. */
  async execute(input: { root?: string }): Promise<CheckResult> {
    const project = await this.projectScan.at(input.root);

    return {
      fronds: project.fronds.length,
      handlers: project.fronds.reduce((count, frond) => count + frond.handlers.length, 0),
      findings: await new ProjectCheck(project).findings(),
    };
  }
}
