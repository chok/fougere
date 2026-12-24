import { writeDerived } from '@fougere/compiler';
import { resolveConventions } from '@fougere/core';
import { frondAliases, loadConfig, projectRootOf } from '@fougere/core/node';
import { TestConfig } from './config/TestConfig.js';

/**
 * The vitest configuration a Fougère project needs, `@fronds/<name>` included, its facade written first.
 * Ex: `fougereTest({ platform: true })` mounts what `platform:` gives each side, for a run whose services are up.
 */
export async function fougereTest({ platform = false, ...added }: Record<string, unknown> & { platform?: boolean } = {}): Promise<Record<string, unknown>> {
  const root = projectRootOf(process.cwd());
  await writeDerived(root);
  const config = await loadConfig(root);
  const conventions = resolveConventions(config.conventions);

  return new TestConfig({
    root,
    fronds: conventions.fronds,
    aliases: await frondAliases(root, conventions),
    isSplit: Object.keys(config.processes ?? {}).length > 0,
    hasPlatform: platform,
  }, added).settings();
}
