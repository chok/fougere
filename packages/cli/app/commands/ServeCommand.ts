import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  BootError,
  createLocalRunner,
  identityFromEnv,
  LogThreshold,
  Protocols,
  Topology,
  type App,
  type FougereConfig,
} from '@fougere/core';
import { answer as webAnswer } from '@fougere/app/answer';
import type { ProjectSources } from '@fougere/app/project';
import { BUILD, Project, FrondAliases } from '@fougere/core/node';
import { LOOPBACK_HOSTS, serve, type RunningReceiver } from '@fougere/transport-http';
import { AppAddress } from '../../src/AppAddress.js';
import { Command, type Typed } from '../../src/command/Command.js';

/** What a host boots, and the sources whose change boots it again — none for what a build wrote. */
export interface Hosting {
  boot(): Promise<App>;
  config: FougereConfig;
  sources?: ProjectSources;
}

/** A process of the topology — the app when none is named — served over HTTP from what `fougere build` wrote. */
export default class ServeCommand extends Command {
  static override readonly example: string = 'fougere serve blog --port 4200';

  static readonly DEFAULT_PORT = AppAddress.FRONDS;

  static override readonly runsBuild: boolean = true;

  private static readonly DRAIN_MS = 5_000;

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
    if (
      address?.port &&
      LOOPBACK_HOSTS.includes(address.hostname.replace(/^\[|\]$/g, ''))
    )
      return Number(address.port);

    return given ? Number(given) : ServeCommand.DEFAULT_PORT;
  }

  async run(typed: Typed): Promise<void> {
    const running = typed.process as string | undefined;
    const root = this.projectRoot();
    const hosting = await this.hosting(root, running);
    const { url } = new Topology(hosting.config).placement(running);
    const host = (typed.host as string | undefined) ?? LOOPBACK_HOSTS[0]!;
    const port = typed.port == null ? ServeCommand.portOf(url) : Number(typed.port);

    let app = await this.boot(hosting);
    const receiver = await this.listen(() => app, hosting.config, host, port).catch(
      async (refusal: NodeJS.ErrnoException) => {
        await app.dispose();
        throw refusal.code === 'EADDRINUSE'
          ? new Error(`Port ${port} is taken. Use --port for another one.`)
          : refusal;
      },
    );

    this.stopOnSignal(receiver, () => app);
    hosting.sources?.watch(
      () =>
        void this.reload(hosting, async (next) => {
          const previous = app;
          app = next;
          await previous
            .drain(ServeCommand.DRAIN_MS)
            .catch((late: Error) => this.ui.warn(late.message));
          await previous.dispose();
        }),
    );
    this.announce(
      app,
      running ?? 'app',
      `http://${host.includes(':') ? `[${host}]` : host}:${receiver.port}`,
    );
  }

  /** The project `fougere build` wrote, booted by Node: `@fronds/<name>` resolves through the table it left. */
  protected async hosting(root: string, running: string | undefined): Promise<Hosting> {
    const built = resolve(root, BUILD.directory);
    if (!new Project(built).frondsFile) {
      throw new Error(
        `Nothing built in ${BUILD.directory}/. Run \`fougere build\` first — or \`fougere dev${running === undefined ? '' : ` ${running}`}\` to run the sources.`,
      );
    }
    const directories = JSON.parse(
      readFileSync(join(built, BUILD.aliases), 'utf8'),
    ) as Record<string, string>;
    new FrondAliases(
      Object.fromEntries(
        Object.entries(directories).map(([alias, directory]) => [
          alias,
          join(built, directory),
        ]),
      ),
    ).register();
    const { bootApp } = await import('@fougere/defaults');

    return {
      boot: () => bootApp(root, { process: running, built }),
      config: await new Project(built).config(),
    };
  }

  /** The lines of the calls it serves are read at `info`, whatever its boot writes. */
  private async boot(hosting: Hosting): Promise<App> {
    const chosen = LogThreshold.fromEnvironment();
    LogThreshold.level = chosen ?? this.bootLevel;
    try {
      return await hosting.boot();
    } finally {
      LogThreshold.level = chosen ?? 'info';
    }
  }

  /** `app` is read at each request, since a change replaces it. */
  private async listen(
    app: () => App,
    config: FougereConfig,
    host: string,
    port: number,
  ): Promise<RunningReceiver> {
    const { verify } = await identityFromEnv();
    const { use } = config.server ?? {};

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
    for (const mount of app.mounts)
      this.ui.step(`${mount.path(app).slice(1)} — ${origin}${mount.path(app)}`);
    this.ui.aside(
      process.env.FOUGERE_ROOT_KEY
        ? 'Signed calls only.'
        : 'Unsigned calls accepted: no FOUGERE_ROOT_KEY.',
    );
    this.ui.aside('Ctrl-C to stop.');
  }

  /** The first signal lets the running calls finish, a second one stops at once. */
  private stopOnSignal(receiver: RunningReceiver, app: () => App): void {
    const stop = async (): Promise<void> => {
      const last = app();
      await last.drain(ServeCommand.DRAIN_MS).then(
        () => receiver.close(),
        (late: Error) => this.ui.warn(late.message),
      );
      await last.dispose();
      process.exit(0);
    };

    for (const signal of ['SIGTERM', 'SIGINT'] as const)
      process.once(signal, () => {
        void stop();
      });
  }

  private async reload(
    hosting: Hosting,
    replace: (next: App) => Promise<void>,
  ): Promise<void> {
    clearTimeout(this.retry);
    const start = performance.now();
    hosting.sources?.forget();
    try {
      const next = await this.boot(hosting);
      this.lastRefusal = undefined;
      this.ui.step(`reloaded in ${(performance.now() - start).toFixed(0)} ms`);
      await replace(next);
    } catch (refusal) {
      const { message } = refusal as Error;
      if (message !== this.lastRefusal) this.ui.error(`reload refused — ${message}`);
      this.lastRefusal = message;
      if (this.isBehind(refusal))
        this.retry = setTimeout(() => {
          void this.reload(hosting, replace);
        }, ServeCommand.RETRY_MS);
    }
  }

  /** The database is brought up to date from another terminal, which changes no file here. */
  private isBehind(refusal: unknown): boolean {
    return (
      refusal instanceof BootError &&
      refusal.reasons.some(({ code }) => code === 'schema-behind')
    );
  }
}
