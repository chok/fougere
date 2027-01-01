import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { useLogger } from '@nuxt/kit';
import type { Nuxt } from '@nuxt/schema';
import { Topology, WITHOUT_GLOBAL_INSTALL } from '@fougere/core';
import { REMOTES } from '@fougere/core/node';
import type { NuxtProject } from './NuxtProject.js';

/** The names of the entities a page imports: a call is addressed by them, so the build may not shorten them. */
export class EntityNames {
  private static readonly SOURCE = /\.(ts|js|tsx)$/;

  constructor(private readonly project: NuxtProject) {}

  keepIn(vite: Nuxt['options']['vite']): void {
    const names = this.all();
    if (names.length === 0) return this.warnOfUnknown();

    const build = (vite.build ??= {});
    build.minify = 'terser';
    const terser = (build.terserOptions ??= {}) as { mangle?: { reserved?: string[] } };
    const mangle = (terser.mangle ??= {});
    mangle.reserved = [...new Set([...(mangle.reserved ?? []), ...names])];
  }

  private all(): string[] {
    const local = this.project.fronds.scan.fronds.flatMap((frond) =>
      frond.entities.map(
        ({ entityClass }) => (entityClass as unknown as { name: string }).name,
      ),
    );

    return [...new Set([...local, ...this.fromRemotes()])];
  }

  private fromRemotes(): string[] {
    const remotes = join(this.project.root, REMOTES);
    if (!existsSync(remotes)) return [];

    return readdirSync(remotes).flatMap((remote) => {
      const entities = join(remotes, remote, this.project.conventions.dirs.entities);
      const files = existsSync(entities) ? readdirSync(entities) : [];

      return files
        .filter((file) => EntityNames.SOURCE.test(file))
        .map((file) => file.replace(EntityNames.SOURCE, ''));
    });
  }

  private warnOfUnknown(): void {
    if (Object.keys(new Topology(this.project.config).addresses()).length === 0) return;

    useLogger('fougere').warn(
      'fougere: a frond runs elsewhere, and its entity names are unknown here, so the production build may rename them ' +
        `and calls to it would fail. Run \`fougere sync\` to bring its entities into remotes/. ${WITHOUT_GLOBAL_INSTALL}`,
    );
  }
}
