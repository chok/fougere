import type { CreateAppOptions, FougereConfig, Transport } from '@fougere/core';
import type { ResolvedStorage } from '@fougere/defaults';

export interface FougereServerConfig {
  /** The whole data layer, as `resolveStorage` composed it. */
  storage?: ResolvedStorage;
  /** What this app takes on beyond its fronds, each stating what it does and what it undoes. */
  extensions?: CreateAppOptions['extensions'];
  /** What the boot line names as the host — 'Nuxt/Nitro', 'Next'. */
  host?: string;
  /** What this app STATES it hosts — `frond('blog', { entities: [Post] })`. */
  fronds?: CreateAppOptions['fronds'];
  /** What the process answers by name, exported beside the fronds a statement states. */
  vocabulary?: CreateAppOptions['vocabulary'];
  /** What `fougere.config.ts` says, when the host already read it. */
  config?: Partial<FougereConfig>;
  /** The app this host is, by its directory under `apps/`; absent, the one it runs from. */
  app?: string;
  /** Who performs an outgoing call, when the default cannot. */
  remoteTransport?: (url: string) => Transport;
  /**
   * This process writes its own schema at boot, for a database born with it.
   * Ex: `path: ':memory:'`.
   */
  migrates?: boolean;
}
