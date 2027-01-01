import { writeDerived } from '@fougere/compiler';
import { Conventions } from '@fougere/core';
import { Project } from '@fougere/core/node';
import { TestConfig } from './config/TestConfig.js';

/**
 * The vitest configuration a Fougère project needs, `@fronds/<name>` included, its facade written first.
 * Ex: `fougereTest({ platform: true })` mounts what `platform:` gives each side, for a run whose services are up.
 */
export async function fougereTest({
  platform = false,
  ...added
}: Record<string, unknown> & { platform?: boolean } = {}): Promise<
  Record<string, unknown>
> {
  const project = Project.around(process.cwd());
  await writeDerived(project.root);
  const config = await project.config();
  const conventions = new Conventions(config.conventions);

  return new TestConfig(
    {
      root: project.root,
      fronds: conventions.fronds,
      aliases: await project.aliases(conventions),
      isSplit: Object.keys(config.processes ?? {}).length > 0,
      hasPlatform: platform,
    },
    added,
  ).settings();
}
