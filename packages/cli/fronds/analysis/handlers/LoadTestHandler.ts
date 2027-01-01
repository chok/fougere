import { loadScript, reachableOps } from '@fougere/testing/load';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AppAddress } from '../../../src/AppAddress.js';
import ProjectScan from '../services/ProjectScan.js';
import { Topology } from '@fougere/core';

export interface LoadScenario {
  /** Where it was written, or `null` when it was only printed. */
  file: string | null;
  facade: string;
  /** Every operation the scenario calls, in the order it lists them. */
  operations: string[];
  script: string;
}

export default class LoadTestHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Write a k6 load test of every operation. */
  async execute(input: {
    root?: string;
    facade?: string;
    out?: string;
    force?: boolean;
    json?: boolean;
  }): Promise<LoadScenario> {
    const { root, fronds, config } = await this.projectScan.at(input.root);
    const facade = input.facade?.trim() || `${AppAddress.url(root)}/_fougere/call`;
    const remotes = new Topology(config).addresses();
    const script = loadScript({ fronds }, { facade, remotes });

    const file =
      input.out === undefined
        ? input.json
          ? null
          : join(root, 'load.js')
        : input.out || null;
    if (file) await this.write(file, script, input.force);

    return {
      file,
      facade,
      operations: reachableOps({ fronds }, { remotes }).map((one) => one.method),
      script,
    };
  }

  /** The weights in an existing file are its owner's. */
  private async write(file: string, script: string, force = false): Promise<void> {
    await writeFile(file, script, { encoding: 'utf8', flag: force ? 'w' : 'wx' }).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== 'EEXIST') throw error;
        throw new Error(
          `${file} already exists, and it may hold your weights. Use --force to replace it, or --out to write elsewhere.`,
        );
      },
    );
  }
}
