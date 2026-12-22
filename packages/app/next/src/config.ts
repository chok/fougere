/** `withFougere(config)` — what Next has to be told so a Fougere app builds. */
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import TerserPlugin from 'terser-webpack-plugin';
import type { NextConfig } from 'next';

import { resolveConventions, type Conventions } from '@fougere/core';
import { HostedProject } from '@fougere/app/project';
import { FACADE, frondNamesOf, projectRootOf, REMOTES, RUNTIME_PACKAGES } from '@fougere/core/node';

const SPECIFIER = '@fronds/facade';

const PRODUCTION_SERVER = 'phase-production-server';

export function withFougere(config: NextConfig = {}, options: { root?: string } = {}): (phase: string) => Promise<NextConfig> {
  return async (phase) => {
    const app = process.cwd();
    const root = options.root ? resolve(app, options.root) : projectRootOf(app);
    process.env.FOUGERE_ROOT = root;
    if (phase === PRODUCTION_SERVER) return nextConfigOf(config, { root, app });

    const project = new HostedProject(root);
    void project.writeDerived();

    return nextConfigOf(config, { root, app, conventions: await project.conventions() });
  };
}

/** The Next config Fougere adds to the app's own — what `withFougere` hands Next once it has written. */
export function nextConfigOf(config: NextConfig, { root, app, conventions = resolveConventions() }: { root: string; app: string; conventions?: Conventions }): NextConfig {
  const userWebpack = config.webpack;
  const scope = conventions.scope;
  const local = join(root, conventions.fronds);
  const elsewhere = frondsElsewhere(root, local, conventions);

  return {
    ...config,
    serverExternalPackages: [
      ...new Set([...(config.serverExternalPackages ?? []), ...RUNTIME_PACKAGES, '@fougere/next']),
    ],
    turbopack: {
      ...config.turbopack,
      resolveAlias: {
        ...config.turbopack?.resolveAlias,
        [SPECIFIER]: `./${relative(app, join(root, FACADE))}`,
        [`${scope}/*.js`]: `./${relative(app, local)}/*.ts`,
        ...Object.fromEntries(elsewhere.map(([name, dir]) => [`${scope}/${name}/*.js`, `./${relative(app, dir)}/*.ts`])),
      },
    },
    webpack: (webpackConfig, context) => {
      const base = userWebpack ? userWebpack(webpackConfig, context) : webpackConfig;

      base.resolve ??= {};
      base.resolve.alias = {
        [SPECIFIER]: join(root, FACADE),
        ...base.resolve.alias,
        ...Object.fromEntries(elsewhere.map(([name, dir]) => [`${scope}/${name}`, dir])),
        [scope]: local,
      };
      base.resolve.extensionAlias = { ...base.resolve.extensionAlias, '.js': ['.js', '.ts', '.tsx'] };

      base.optimization ??= {};
      const isJsMinifier = (m: unknown) => String(m).includes('minify-webpack-plugin');
      base.optimization.minimizer = [
        ...(base.optimization.minimizer ?? []).filter((m: unknown) => !isJsMinifier(m)),
        new TerserPlugin({ terserOptions: { keep_classnames: true } }),
      ];

      return base;
    },
  };
}

function frondsElsewhere(root: string, local: string, conventions: Conventions): [string, string][] {
  const remotes = join(root, REMOTES);
  const synced = (existsSync(remotes) ? readdirSync(remotes, { withFileTypes: true }) : [])
    .filter((entry) => entry.isDirectory() && !existsSync(join(local, entry.name)))
    .map((entry): [string, string] => [entry.name, join(remotes, entry.name)]);
  const renamed = [...frondNamesOf(root, conventions)].map(([directory, name]): [string, string] => [name, join(local, directory)]);

  return [...synced, ...renamed];
}
