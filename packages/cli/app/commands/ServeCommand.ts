import { existsSync, readFileSync, watch } from 'node:fs';
import { join, resolve } from 'node:path';
import { BootError, createLocalRunner, identityFromEnv, LogThreshold, Protocols, setLogLevel, Topology, type App } from '@fougere/core';
import { answer as webAnswer } from '@fougere/app/answer';
import { ALIASES, appOptionsFileIn, BUILD_DIRECTORY, loadConfig, registerFrondAliases } from '@fougere/core/node';
import { Registry } from '@fougere/registry';
import { LOOPBACK_HOSTS, serve, type RunningReceiver } from '@fougere/transport-http';
import { AppAddress } from '../../src/AppAddress.js';
import { Command, type Typed } from '../../src/command/Command.js';

/** What a host boots, and the directories whose change boots it again — none for what a build wrote. */
export interface Hosting {
  boot(): Promise<App>;
  watched: string[];
  /** The files of the project's root that change it too. */
  isRootFile?(name: string): boolean;
}

/** A process of the topology — the app when none is named — served over HTTP from what `fougere build` wrote. */
export default class ServeCommand extends Command {
  static override readonly example: string = 'fougere serve blog --port 4200';

  static readonly DEFAULT_PORT = AppAddress.FRONDS;

  static override readonly runsBuild: boolean = true;

  private static readonly DRAIN_MS = 5_000;

  /** How long the files are left to settle before one change boots again. */
  private static readonly SETTLE_MS = 60;

  /** How long before a reload the database held back is tried again. */
  private static readonly RETRY_MS = 1_000;

  private retry: NodeJS.Timeout | undefined;

  /** Why the last reload was refused, said once however many times it is tried. */
  private lastRefusal: string | undefined;

  /** What a boot writes at least. */
  protected readonly bootLevel: 'info' | 'warn' = 'info';

  /**
   * Where it listens: the port of a `url` on this machine, else the one the platform gives in `PORT`.
   * Ex: `https://blog.example.com` is where the others reach it, never where it listens.
   */
  static portOf(url: string | undefined, given = process.env.PORT): number {
    const address = url === undefined ? undefined : new URL(url);
    if (address?.port && LOOPBACK_HOSTS.includes(address.hostname.replace(/^\[|\]$/g, ''))) return Number(address.port);

    return given ? Number(given) : ServeCommand.DEFAULT_PORT;
  }

  async run(typed: Typed): Promise<void> {
    const running = typed.process as string | undefined;
    const root = this.projectRoot();
    const { url } = Topology.of(await loadConfig(root)).placement(running);
    const hosting = await this.hosting(root, running);
    const host = (typed.host as string | undefined) ?? LOOPBACK_HOSTS[0]!;
    const port = typed.port == null ? ServeCommand.portOf(url) : Number(typed.port);

    let app = await this.boot(hosting);
    const receiver = await this.listen(() => app, root, host, port).catch(async (refusal: NodeJS.ErrnoException) => {
      await app.dispose();
      throw refusal.code === 'EADDRINUSE' ? new Error(`Port ${port} is taken. Use --port for another one.`) : refusal;
    });

    this.announce(app, running ?? 'app', `http://${host.includes(':') ? `[${host}]` : host}:${receiver.port}`);
    this.stopOnSignal(receiver, () => app);
    this.watch(hosting, () => this.reload(hosting, async (next) => {
      const previous = app;
      app = next;
      await previous.drain(ServeCommand.DRAIN_MS).catch((late: Error) => this.ui.warn(late.message));
      await previous.dispose();
    }));
  }

  /** The project `fougere build` wrote, booted by Node: `@fronds/<name>` resolves through the table it left. */
  protected async hosting(root: string, running: string | undefined): Promise<Hosting> {
    const built = resolve(root, BUILD_DIRECTORY);
    if (!appOptionsFileIn(built)) {
      throw new Error(`Nothing built in ${BUILD_DIRECTORY}/. Run \`fougere build\` first — or \`fougere dev${running === undefined ? '' : ` ${running}`}\` to run the sources.`);
    }
    const directories = JSON.parse(readFileSync(join(built, ALIASES), 'utf8')) as Record<string, string>;
    registerFrondAliases(Object.fromEntries(Object.entries(directories).map(([alias, directory]) => [alias, join(built, directory)])));
    const { bootApp } = await import('@fougere/defaults');

    return { boot: () => bootApp(root, { process: running, built }), watched: [] };
  }

  /** The lines of the calls it serves are read at `info`, whatever its boot writes. */
  private async boot(hosting: Hosting): Promise<App> {
    const chosen = LogThreshold.fromEnvironment();
    setLogLevel(chosen ?? this.bootLevel);
    try {
      return await hosting.boot();
    } finally {
      setLogLevel(chosen ?? 'info');
    }
  }

  /** `app` is read at each request, since a change replaces it. */
  private async listen(app: () => App, root: string, host: string, port: number): Promise<RunningReceiver> {
    const { verify } = await identityFromEnv();
    const { use } = (await loadConfig(root)).server ?? {};

    return serve((call, invocation) => createLocalRunner(app())(call, invocation), {
      port,
      host,
      hosts: [host],
      verify,
      beside: (request) => webAnswer(app(), request),
      answer: (door, received) => app().answer(door, received),
      use,
    });
  }

  private announce(app: App, name: string, origin: string): void {
    this.ui.success(`${name} — ${origin}`);
    for (const [protocol, options] of Object.entries(app.protocols)) {
      const mountedAt = Protocols.resolve(protocol).mountedAt?.(options);
      if (mountedAt !== undefined) this.ui.step(`${protocol} — ${origin}${mountedAt}`);
    }
    for (const mount of app.mounts) this.ui.step(`${mount.path(app).slice(1)} — ${origin}${mount.path(app)}`);
    this.ui.aside(process.env.FOUGERE_ROOT_KEY ? 'Signed calls only.' : 'Unsigned calls accepted: no FOUGERE_ROOT_KEY.');
    this.ui.aside('Ctrl-C to stop.');
  }

  /** The first signal lets the running calls finish, a second one stops at once. */
  private stopOnSignal(receiver: RunningReceiver, app: () => App): void {
    const stop = async (): Promise<void> => {
      const last = app();
      await last.drain(ServeCommand.DRAIN_MS).then(() => receiver.close(), (late: Error) => this.ui.warn(late.message));
      await last.dispose();
      process.exit(0);
    };

    for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => { void stop(); });
  }

  private async reload(hosting: Hosting, replace: (next: App) => Promise<void>): Promise<void> {
    clearTimeout(this.retry);
    const start = performance.now();
    try {
      const next = await Registry.reloading(() => this.boot(hosting), () => {});
      this.lastRefusal = undefined;
      this.ui.step(`reloaded in ${(performance.now() - start).toFixed(0)} ms`);
      await replace(next);
    } catch (refusal) {
      const { message } = refusal as Error;
      if (message !== this.lastRefusal) this.ui.error(`reload refused — ${message}`);
      this.lastRefusal = message;
      if (this.isBehind(refusal)) this.retry = setTimeout(() => { void this.reload(hosting, replace); }, ServeCommand.RETRY_MS);
    }
  }

  /** The database is brought up to date from another terminal, which changes no file here. */
  private isBehind(refusal: unknown): boolean {
    return refusal instanceof BootError && refusal.reasons.some(({ code }) => code === 'schema-behind');
  }

  private watch({ watched, isRootFile }: Hosting, onChange: () => Promise<void>): void {
    let settling: NodeJS.Timeout | undefined;
    const settle = () => {
      clearTimeout(settling);
      settling = setTimeout(() => { void onChange(); }, ServeCommand.SETTLE_MS);
    };
    for (const path of watched.filter((directory) => existsSync(directory))) watch(path, { recursive: true }, settle);
    if (isRootFile) watch(this.projectRoot(), (_, name) => { if (name && isRootFile(name)) settle(); });
  }
}
