import { join } from 'node:path';
import { FACADE, Project, RUNTIME_PACKAGES } from '@fougere/core/node';
import type { Conventions } from '@fougere/core';
import type { HostedProject } from '@fougere/app/project';
import type { UserConfig } from 'vite';
import type { FougereViteOptions } from './FougereViteOptions.js';

type Aliases = Record<string, string>;
type Mangle = { reserved?: string[] };

/** What a Vite config has to say for a Fougere app, written over what the framework's plugins left. */
export class BuildConfig {
  constructor(
    private readonly config: UserConfig,
    private readonly options: FougereViteOptions,
  ) {}

  async writeFor(project: HostedProject): Promise<void> {
    const conventions = await project.conventions();
    this.keepOutside();
    this.resolveFronds({
      '@fronds/facade': join(project.root, FACADE),
      ...(await new Project(project.root).aliases(conventions)),
    });
    if (this.options.keepClassNames !== false)
      this.keepNames(this.namesOf(project, conventions));
  }

  /** The app boots from its sources, which a bundle would hold a second time. */
  private keepOutside(): void {
    const ssr = (this.config.ssr ??= {});
    if (ssr.external === true) return;

    ssr.external = [
      ...new Set([
        ...(ssr.external ?? []),
        ...RUNTIME_PACKAGES,
        ...(this.options.external ?? []),
      ]),
    ];
  }

  private resolveFronds(fronds: Aliases): void {
    const resolve = (this.config.resolve ??= {});
    resolve.tsconfigPaths ??= true;
    resolve.alias = Array.isArray(resolve.alias)
      ? [
          ...resolve.alias,
          ...Object.entries(fronds).map(([find, replacement]) => ({ find, replacement })),
        ]
      : { ...resolve.alias, ...fronds };
  }

  private namesOf(project: HostedProject, conventions: Conventions): string[] {
    return [...(this.options.reserved ?? []), ...project.entityNames(conventions)];
  }

  /** An entity is addressed by its name, which a minifier shortens: terser alone can be told not to. */
  private keepNames(names: readonly string[]): void {
    if (names.length === 0) return;

    const build = (this.config.build ??= {});
    const terser = (build.terserOptions ?? {}) as { mangle?: Mangle };
    build.minify = 'terser';
    build.terserOptions = {
      ...terser,
      keep_classnames: true,
      mangle: {
        ...terser.mangle,
        reserved: [...new Set([...(terser.mangle?.reserved ?? []), ...names])],
      },
    };
  }
}
