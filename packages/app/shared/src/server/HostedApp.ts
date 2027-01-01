import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  applyConfig,
  createApp,
  InstalledTerms,
  Logger,
  migrating,
  Conventions,
  Topology,
} from '@fougere/core';
import {
  JITI_OPTIONS,
  Project,
  ConfigFile,
  ConfigModules,
  ProjectFile,
} from '@fougere/core/node';
import {
  appOptionsOf,
  ProcessOptions,
  resolveStorage,
  type ResolvedStorage,
} from '@fougere/defaults';
import type { App, CreateAppOptions, FougereConfig } from '@fougere/core';
import { HostedProject } from '../project/HostedProject.js';
import { Attempt } from './Attempt.js';
import type { FougereServerConfig } from './FougereServerConfig.js';

/** The app one configuration gives: its config read once, its boot done once. */
export class HostedApp {
  private readonly config = new Attempt(() => this.readConfig());
  private readonly app = new Attempt(() => this.boot());

  constructor(private readonly options: FougereServerConfig = {}) {}

  /** The same app with these options over its own, not booted. */
  with(options: Partial<FougereServerConfig> = {}): HostedApp {
    return new HostedApp({ ...this.options, ...options });
  }

  configured(): Promise<FougereConfig> {
    return this.config.get();
  }

  booted(): Promise<App> {
    return this.app.get();
  }

  /** The project it reads its fronds from, none when a host hands them over. */
  get project(): HostedProject | undefined {
    return this.readsSources() ? new HostedProject(this.root) : undefined;
  }

  hasStarted(): boolean {
    return this.app.hasStarted();
  }

  /** Lets the running calls finish, then releases what the app holds; an app that refused to boot holds nothing. */
  async release(timeoutMs?: number): Promise<void> {
    const app = await this.app.get().catch(() => undefined);
    await app?.drain(timeoutMs);
    await app?.dispose();
  }

  private get directory(): string {
    return process.cwd();
  }

  private get root(): string {
    return process.env.FOUGERE_ROOT ?? Project.around(this.directory).root;
  }

  private async readConfig(): Promise<FougereConfig> {
    if (this.options.config) return this.options.config;

    await this.loadSourcesWith();

    return (
      (await (ConfigFile.near(this.directory) ?? ConfigFile.near(this.root))?.load()) ??
      {}
    );
  }

  private async boot(): Promise<App> {
    const start = performance.now();
    const log = new Logger('boot');
    log.info(`booting (${this.options.host ?? 'app'})`);

    const config = await this.configured();
    applyConfig(config);
    if (this.readsSources())
      await this.loadSourcesWith(
        await new Project(this.root).aliases(new Conventions(config.conventions)),
      );

    const read = this.options.fronds
      ? this.options
      : await appOptionsOf(this.root, { conventions: config.conventions });
    const app = await InstalledTerms.installFor(read.vocabulary ?? [], async () =>
      createApp(await this.appOptions(config, read)),
    );
    log.info(`ascent: ${app.extensions().join(' → ') || 'nothing declared'}`);
    log.info(
      `ready in ${(performance.now() - start).toFixed(0)}ms — ${app.fronds.length} frond(s)`,
    );

    return app;
  }

  private async appOptions(
    config: FougereConfig,
    { fronds = [], vocabulary }: Pick<CreateAppOptions, 'fronds' | 'vocabulary'>,
  ): Promise<CreateAppOptions> {
    const { app, remoteTransport, extensions = [], storage: given } = this.options;
    const name = app ?? Project.around(this.directory).appAt(this.directory);
    const placement = new Topology(config).placement(undefined, name);
    const fromConfig = await new ConfigModules(config.fronds).fronds();
    const storage = given ?? resolveStorage(config.sources, this.root);

    return new ProcessOptions({
      name: name ?? new Project(this.root).name,
      config,
      placement,
      fronds: [...fronds, ...fromConfig],
      vocabulary,
      remoteTransport,
      extensions: [...this.migration(storage), ...extensions],
      storage,
      closesStorage: given === undefined,
    }).all;
  }

  private migration(
    storage: ResolvedStorage,
  ): NonNullable<CreateAppOptions['extensions']> {
    return this.options.migrates ? [migrating((app) => storage.migrate?.(app))] : [];
  }

  private readsSources(): boolean {
    return this.options.fronds === undefined || this.options.config === undefined;
  }

  private async loadSourcesWith(alias?: Record<string, string>): Promise<void> {
    if (!this.readsSources()) return;

    const { createJiti } = await import('jiti');
    const jiti = createJiti(pathToFileURL(resolve(this.directory) + sep).href, {
      ...JITI_OPTIONS,
      ...(alias ? { alias } : {}),
    });
    ProjectFile.loader = (filePath) => jiti.import(filePath);
  }
}
