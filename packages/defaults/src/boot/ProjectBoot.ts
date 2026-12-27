import { applyConfig, createApp, Logger, Topology, type App, type CreateAppOptions, type Extension, type FougereConfig, type Transport } from '@fougere/core';
import { configModules, loadConfig, projectNameOf, refuseUnknownApps } from '@fougere/core/node';
import { Registry } from '@fougere/registry';
import type { Container } from '@fougere/container';
import type { ResolvedStorage } from '../storage/ResolvedStorage.js';
import { ProcessOptions, type ProcessStart } from './ProcessOptions.js';
import { ProjectFronds } from './ProjectFronds.js';
import { ProjectModules } from './ProjectModules.js';

export interface BootOptions {
  /** Project root. Defaults to process.cwd(). */
  root?: string;
  /** Where `fougere build` wrote the project as JavaScript. */
  built?: string;
  /** Override config (merged with fougere.config.ts). */
  config?: Partial<FougereConfig>;
  /** The container to resolve through. Absent, core builds its own. */
  createContainer?: () => Container;
  /** The process of `processes:` this boot is; absent, the app. */
  process?: string;
  /** The app this boot is, by its directory under `apps/`, when it is no process. */
  app?: string;
  /** Boots only these fronds, the topology unread — a test booting the frond it sits in. */
  only?: string[];
  /** Where the fronds elsewhere answer, the topology unread. */
  remotes?: Record<string, string>;
  /** Replaces the transport every address of the topology names by its scheme. */
  remoteTransport?: (url: string) => Transport;
  /** Carries an announced event out of this process. */
  onEmit?: CreateAppOptions['onEmit'];
  /** The data layer, built from the config — `boot()` called the factory, so `boot()` closes it. */
  storage?: (config: FougereConfig) => ResolvedStorage;
  /** What this app takes on beyond its fronds; a member with the same name replaces the framework's. */
  extensions?: readonly (Extension | undefined)[];
}

type FrondsRead = Awaited<ReturnType<ProjectFronds['read']>>;

/** One process of a project started from its files: its config, its fronds, then its sources. */
export class ProjectBoot {
  private readonly root: string;

  /** Where its code is read: what the build wrote, else its sources. */
  private readonly code: string;

  private readonly log = new Logger('boot');

  constructor(private readonly options: BootOptions) {
    this.root = options.root ?? process.cwd();
    this.code = options.built ?? this.root;
  }

  async run(): Promise<App> {
    const start = performance.now();
    this.log.info(`root: ${this.root}`);

    const config = await this.config();
    const read = await new ProjectFronds(this.code, config.conventions).read();
    const app = await Registry.installFor(read.vocabulary, async () => createApp(new ProcessOptions(await this.start(config, read)).all));
    this.log.info(`ascent: ${app.extensions().join(' → ') || 'nothing declared'}`);
    this.log.info(`ready in ${(performance.now() - start).toFixed(0)}ms — ${app.fronds.length} frond(s)`);

    return app;
  }

  private async config(): Promise<FougereConfig> {
    const config: FougereConfig = { ...await loadConfig(this.code), ...this.options.config };
    applyConfig(config);
    refuseUnknownApps(config, this.root);
    this.log.info('config loaded');

    return config;
  }

  /** The sources come last: nothing is left open when a frond does not load. */
  private async start(config: FougereConfig, { fronds, vocabulary }: FrondsRead): Promise<ProcessStart> {
    const { process: name, app, createContainer, remoteTransport, onEmit, extensions } = this.options;
    const placement = this.placement(config);
    const fromConfig = await configModules(config.fronds, new ProjectModules(this.root, this.options.built).load);

    return {
      name: name ?? app ?? projectNameOf(this.root),
      config,
      placement,
      fronds: [...fronds, ...fromConfig.fronds],
      vocabulary,
      createContainer,
      remoteTransport,
      onEmit,
      extensions,
      storage: this.options.storage?.(config),
    };
  }

  private placement(config: FougereConfig): ProcessStart['placement'] {
    const { only, remotes, process: name, app } = this.options;
    if (only === undefined && remotes === undefined) return Topology.of(config).placement(name, app);

    return { only, remotes: remotes ?? {}, platform: config.platform ?? [] };
  }
}
