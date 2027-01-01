import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Conventions, Topology } from '@fougere/core';
import { Project } from '@fougere/core/node';
import { Command, type Typed } from '../../src/command/Command.js';
import { RootKey } from '../../src/RootKey.js';

/** Binds one frond's name to a fresh key signed by the root; the key is printed as lines of an `.env`, never stored. */
export default class GrantCommand extends Command {
  static override readonly example: string = 'fougere grant billing';

  async run(typed: Typed): Promise<void> {
    const frond = String(typed.frond);
    const { key, grant } = await new RootKey(this.projectRoot()).grant(frond);

    this.ui.line(`FOUGERE_KEY=${key}\nFOUGERE_GRANT=${grant}`);
    this.ui.aside(`For '${frond}' alone: secret, printed once.`);
    if (!(await this.fronds()).includes(frond))
      this.ui.aside(
        `This project has no frond '${frond}' — right if its code lives elsewhere.`,
      );
  }

  private async fronds(): Promise<string[]> {
    const config = await new Project(this.projectRoot()).config();
    const scanned = await readdir(
      join(this.projectRoot(), new Conventions(config.conventions).fronds),
    ).catch(() => []);

    return [
      ...scanned,
      ...Object.keys(config.fronds ?? {}),
      ...Object.keys(new Topology(config).addresses()),
    ];
  }
}
