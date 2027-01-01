import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import type { Conventions } from '@fougere/core';
import { RUNTIME_PACKAGES } from '@fougere/core/node';
import { FrondModules } from './FrondModules.js';

type Webpack = NonNullable<NextConfig['webpack']>;

/** What Next has to be told for a Fougere app, over what the app's own config says. */
export class BuildConfig {
  private static readonly ENTITY_NAME = fileURLToPath(
    new URL('./entity-name.js', import.meta.url),
  );

  private readonly modules: FrondModules;

  constructor(
    private readonly own: NextConfig,
    private readonly project: { root: string; app: string; conventions: Conventions },
  ) {
    this.modules = new FrondModules(project.root, project.app, project.conventions);
  }

  get all(): NextConfig {
    return {
      ...this.own,
      serverExternalPackages: this.externalPackages,
      turbopack: this.turbopack,
      webpack: this.webpack,
    };
  }

  private get externalPackages(): string[] {
    return [
      ...new Set([
        ...(this.own.serverExternalPackages ?? []),
        ...RUNTIME_PACKAGES,
        '@fougere/next',
      ]),
    ];
  }

  private get turbopack(): NextConfig['turbopack'] {
    const { turbopack = {} } = this.own;

    return {
      ...turbopack,
      resolveAlias: { ...turbopack.resolveAlias, ...this.modules.forTurbopack },
      rules: {
        [`**/${this.project.conventions.dirs.entities}/*.ts`]: {
          loaders: [BuildConfig.ENTITY_NAME],
        },
        ...turbopack.rules,
      },
    };
  }

  private readonly webpack: Webpack = (given, context) => {
    const config = this.own.webpack ? this.own.webpack(given, context) : given;
    config.resolve ??= {};
    config.resolve.alias = this.modules.aliases(config.resolve.alias);
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.js', '.ts', '.tsx'],
    };
    config.module ??= {};
    config.module.rules = [
      ...(config.module.rules ?? []),
      { test: this.entityFile, enforce: 'pre', use: [BuildConfig.ENTITY_NAME] },
    ];

    return config;
  };

  private get entityFile(): RegExp {
    return new RegExp(
      `[\\\\/]${this.project.conventions.dirs.entities}[\\\\/][^\\\\/]+\\.tsx?$`,
    );
  }
}
