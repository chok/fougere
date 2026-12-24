import type { Nuxt } from '@nuxt/schema';
import type { Nitro, NitroConfig } from 'nitropack';
import { RegisteringFiles } from './RegisteringFiles.js';

type SideEffects = (id: string, external: boolean) => boolean;

/** What Nitro has to be told so the server it builds still holds an app: names, contexts, and files imported for what they register. */
export class NitroBuild {
  constructor(private readonly registering = new RegisteringFiles()) {}

  configureIn(nuxt: Nuxt): void {
    nuxt.hook('nitro:config', (config) => this.configure(config));
    nuxt.hook('nitro:init', (nitro) => this.keepRegisteringFiles(nitro));
  }

  private configure(config: NitroConfig): void {
    const rollup = (config.rollupConfig ??= {} as NonNullable<NitroConfig['rollupConfig']>);
    rollup.external ??= [];
    if (Array.isArray(rollup.external)) rollup.external.push('@fougere/compiler');

    config.experimental = { ...config.experimental, asyncContext: true };
    config.esbuild = { ...config.esbuild, options: { ...config.esbuild?.options, keepNames: true } };
  }

  private keepRegisteringFiles(nitro: Nitro): void {
    nitro.hooks.hook('rollup:before', (_nitro, rollup) => {
      const treeshake = rollup.treeshake as { moduleSideEffects?: unknown } | undefined;
      const listed = treeshake?.moduleSideEffects;
      if (!treeshake || typeof listed !== 'function') return;

      treeshake.moduleSideEffects = (id: string, external: boolean) => external || (listed as SideEffects)(id, external) || this.registering.has(id);
    });
  }
}
