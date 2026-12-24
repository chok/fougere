/** What a build reads of the project around it, and writes into it. */
import { createJiti } from 'jiti';
import { resolveConventions, type Conventions } from '@fougere/core';
import { JITI_OPTIONS, configFileIn } from '@fougere/core/node';

/** The project a host builds. */
export class HostedProject {
  constructor(readonly root: string) {}

  /** The names its config changes, the others as they are. */
  async conventions(): Promise<Conventions> {
    const file = configFileIn(this.root);
    if (file === undefined) return resolveConventions();

    const config = await createJiti(import.meta.url, JITI_OPTIONS).import<{ default?: Config } & Config>(file);

    return resolveConventions((config.default ?? config).conventions);
  }

  /** Writes the fronds, the facade and the names; a scan that fails is said and stops nothing. */
  async writeDerived(): Promise<void> {
    try {
      const { writeDerived } = await import('@fougere/compiler');
      await writeDerived(this.root);
    } catch (error) {
      console.warn(`[fougere] the scan failed, so @fronds/facade was not written: ${(error as Error).message}`);
    }
  }
}

type Config = { conventions?: Parameters<typeof resolveConventions>[0] };
