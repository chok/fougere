/** `withFougere(config)` — what Next has to be told so a Fougere app builds. */
import { resolve } from 'node:path';
import type { NextConfig } from 'next';
import { HostedProject } from '@fougere/app/project';
import { Conventions } from '@fougere/core';
import { Project } from '@fougere/core/node';
import { BuildConfig } from './BuildConfig.js';

const PRODUCTION_SERVER = 'phase-production-server';

/**
 * The config of a Next app that holds Fougere, whose own config stays as it is.
 * Ex: `export default withFougere({ reactStrictMode: true })`.
 */
export function withFougere(
  config: NextConfig = {},
  options: { root?: string } = {},
): (phase: string) => Promise<NextConfig> {
  return async (phase) => {
    const app = process.cwd();
    const root = options.root ? resolve(app, options.root) : Project.around(app).root;
    process.env.FOUGERE_ROOT = root;
    if (phase === PRODUCTION_SERVER)
      return new BuildConfig(config, { root, app, conventions: Conventions.default }).all;

    const project = new HostedProject(root);
    const [conventions] = await Promise.all([
      project.conventions(),
      project.writeDerived(),
    ]);

    return new BuildConfig(config, { root, app, conventions }).all;
  };
}
