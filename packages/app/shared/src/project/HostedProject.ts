/** What a build reads of the project around it, and writes into it. */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createJiti } from 'jiti';
import { Conventions, FougereError, type FougereConfig } from '@fougere/core';
import { JITI_OPTIONS, REMOTES, Project } from '@fougere/core/node';

/** The project a host builds. */
export class HostedProject {
  private static readonly SOURCE = /\.(ts|tsx|js)$/;

  constructor(readonly root: string) {}

  /** The names its config changes, the others as they are. */
  async conventions(): Promise<Conventions> {
    const file = new Project(this.root).configFile;
    if (!file) return new Conventions();

    const config = await createJiti(import.meta.url, JITI_OPTIONS).import<
      { default?: Config } & Config
    >(file.path);

    return new Conventions((config.default ?? config).conventions);
  }

  /** The entities of its fronds, those of another project included, by the file each is written in: a build may not shorten these names. */
  entityNames({ fronds, dirs }: Conventions): string[] {
    const files = [fronds, REMOTES].flatMap((directory) =>
      HostedProject.namesIn(join(this.root, directory)).flatMap((frond) =>
        HostedProject.namesIn(join(this.root, directory, frond, dirs.entities)),
      ),
    );

    return [
      ...new Set(
        files
          .filter((file) => HostedProject.SOURCE.test(file) && !file.endsWith('.d.ts'))
          .map((file) => file.replace(HostedProject.SOURCE, '')),
      ),
    ];
  }

  private static namesIn(directory: string): string[] {
    return existsSync(directory) && statSync(directory).isDirectory()
      ? readdirSync(directory)
      : [];
  }

  /** Writes the fronds, the facade and the names; a scan that fails is said and stops nothing. */
  async writeDerived(): Promise<void> {
    try {
      const { writeDerived } = await import('@fougere/compiler');
      await writeDerived(this.root);
    } catch (error) {
      console.warn(
        `[fougere] the scan failed, so @fronds/facade was not written: ${FougereError.from(error).message}`,
      );
    }
  }
}

type Config = Pick<FougereConfig, 'conventions'>;
