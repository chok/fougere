import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { applyConfig, createApp, Logger, migrating, resolveConventions, Topology } from '@fougere/core';
import { JITI_OPTIONS, appRunningIn, configFileNear, configModules, frondAliases, loadNearestConfig, projectNameOf, projectRootOf, setModuleLoader } from '@fougere/core/node';
import { appOptionsOf, ProcessOptions, resolveStorage, type ResolvedStorage } from '@fougere/defaults';
import { Registry } from '@fougere/registry';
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
    return process.env.FOUGERE_ROOT ?? projectRootOf(this.directory);
  }

  private async readConfig(): Promise<FougereConfig> {
    if (this.options.config) return this.options.config as FougereConfig;

    await this.loadSourcesWith();

    return loadNearestConfig(configFileNear(this.directory) === undefined ? this.root : this.directory);
  }

  private async boot(): Promise<App> {
    const start = performance.now();
    const log = new Logger('boot');
    log.info(`booting (${this.options.host ?? 'app'})`);

    const config = await this.configured();
    applyConfig(config);
    if (this.readsSources()) await this.loadSourcesWith(await frondAliases(this.root, resolveConventions(config.conventions)));

    const read = this.options.fronds ? this.options : await appOptionsOf(this.root, { conventions: config.conventions });
    const app = await Registry.installFor(read.vocabulary ?? [], async () => createApp(await this.appOptions(config, read)));
    log.info(`ascent: ${app.extensions().join(' → ') || 'nothing declared'}`);
    log.info(`ready in ${(performance.now() - start).toFixed(0)}ms — ${app.fronds.length} frond(s)`);

    return app;
  }

  private async appOptions(config: FougereConfig, { fronds = [], vocabulary }: Pick<CreateAppOptions, 'fronds' | 'vocabulary'>): Promise<CreateAppOptions> {
    const { app, remoteTransport, extensions = [], storage: given } = this.options;
    const name = app ?? appRunningIn(this.directory);
    const placement = Topology.of(config).placement(undefined, name);
    const { fronds: fromConfig } = await configModules(config.fronds);
    const storage = given ?? resolveStorage(config.sources, this.root);

    return new ProcessOptions({
      name: name ?? projectNameOf(this.root),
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

  private migration(storage: ResolvedStorage): NonNullable<CreateAppOptions['extensions']> {
    return this.options.migrates ? [migrating((app) => storage.migrate?.(app))] : [];
  }

  private readsSources(): boolean {
    return this.options.fronds === undefined || this.options.config === undefined;
  }

  private async loadSourcesWith(alias?: Record<string, string>): Promise<void> {
    if (!this.readsSources()) return;

    const { createJiti } = await import('jiti');
    const jiti = createJiti(pathToFileURL(resolve(this.directory) + sep).href, { ...JITI_OPTIONS, ...(alias ? { alias } : {}) });
    setModuleLoader((filePath) => jiti.import(filePath) as Promise<Record<string, unknown>>);
  }
}
