import { createRequire } from 'node:module';
import { CrossingsReporter } from './fault/CrossingsReporter.js';
import { resolveConventions } from '@fougere/core';
import { writeDerived } from '@fougere/compiler';
import { frondAliases, loadConfig, projectRootOf } from '@fougere/core/node';

/**
 * The vitest configuration a Fougère project needs, `@fronds/<name>` included, its facade written first.
 * Ex: `fougereTest({ platform: true })` mounts what `platform:` gives each side, for a run whose services are up.
 */
export async function fougereTest({ platform = false, ...overrides }: Record<string, unknown> & { platform?: boolean } = {}): Promise<Record<string, unknown>> {
  const root = projectRootOf(process.cwd());
  await writeDerived(root);
  const config = await loadConfig(root);
  const fronds = await frondAliases(root, resolveConventions(config.conventions));
  const processes = Object.keys(config.processes ?? {});
  const require = createRequire(import.meta.url);
  let graphqlDir: string | undefined;
  try {
    graphqlDir = require.resolve('graphql').replace(/\/index\.js$/, '');
  } catch {
  }

  const base = {
    resolve: graphqlDir ? { alias: { ...fronds, graphql: graphqlDir }, dedupe: ['graphql'] } : { alias: fronds },
    test: {
      include: ['tests/**/*.test.ts', 'fronds/*/tests/**/*.test.ts'],
      server: { deps: { inline: [/@fougere\//, '@pothos/core'] } },
      testTimeout: 20_000,
    },
  };

  const test = { ...base.test, ...(overrides.test as object), provide: { fougerePlatform: platform } };

  return {
    ...base,
    ...overrides,
    resolve: { ...base.resolve, ...(overrides.resolve as object | undefined) },
    test: processes.length === 0
      ? { ...test, projects: projectsOf(processes) }
      : { ...test, projects: projectsOf(processes), reporters: [...((test as { reporters?: unknown[] }).reporters ?? ['default']), new CrossingsReporter(root)] },
  };
}

function projectsOf(processes: readonly string[]): Record<string, unknown>[] {
  return [
    { extends: true, test: { name: 'monolith' } },
    ...(processes.length === 0 ? [] : [{ extends: true, test: { name: 'split', include: ['tests/**/*.test.ts'], provide: { fougereSplit: true } } }]),
  ];
}
