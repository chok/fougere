import { createLocalRunner, identityFromEnv, LogThreshold, Protocols, setLogLevel, Topology, type App, type Transport } from '@fougere/core';
import { answer as webAnswer } from '@fougere/app/answer';
import { ALIASES, BUILD_DIRECTORY, loadConfig, projectRootOf, registerFrondAliases, appOptionsFileIn } from '@fougere/core/node';
import { readFileSync, watch } from 'node:fs';
import { join, resolve } from 'node:path';

import { Registry } from '@fougere/registry';
import { LOOPBACK_HOSTS, serve, type ReceiveOptions, type RunningReceiver } from '@fougere/transport-http';
import type { ui as createUi } from '../../src/ui.js';

type Ui = ReturnType<typeof createUi>;

const DRAIN_MS = 5_000;

const SETTLE_MS = 60;

/** What a host boots, and the directories whose change boots it again — none for what a build wrote. */
export interface Hosting {
  boot(): Promise<App>;
  watched: string[];
}

/** A process of the topology — the app when none is named — served over HTTP from what `fougere build` wrote. */
export default class ServeCommand {
  static DEFAULT_PORT = 4100;
  /** Starts what `fougere build` wrote, so the runner installs no loader for the project's TypeScript. */
  static built = true;
  /** The command a usage line names. */
  protected verb = 'serve';

  constructor(_app: App, private ui: Ui) {}

  /**
   * Where it listens: the port of a `url` on this machine, else the one the platform gives in `PORT`.
   * Ex: `https://blog.example.com` is where the others reach it, never where it listens.
   */
  static portOf(url: string | undefined, given = process.env.PORT): number {
    const address = url === undefined ? undefined : new URL(url);
    if (address?.port && LOOPBACK_HOSTS.includes(address.hostname.replace(/^\[|\]$/g, ''))) return Number(address.port);

    return given ? Number(given) : ServeCommand.DEFAULT_PORT;
  }

  async run(raw: Record<string, unknown>) {
    const running = raw.process as string | undefined;
    const root = projectRootOf(process.cwd());
    const placement = Topology.of(await loadConfig(root)).placement(running);
    const hosting = await this.hosting(root, running);

    setLogLevel(LogThreshold.fromEnvironment() ?? 'info');
    let hosted = await hosting.boot();
    let current: Transport = createLocalRunner(hosted);

    const port = raw.port != null ? Number(raw.port) : ServeCommand.portOf(placement.url);
    const { verify, requireIdentity } = await identityFromEnv();
    const beside = (request: Request) => webAnswer(hosted, request);
    const answer: ReceiveOptions['answer'] = (door, received) => hosted.answer(door, received);
    const { use } = (await loadConfig(root)).server ?? {};
    const host = (raw.host as string | undefined) ?? LOOPBACK_HOSTS[0]!;
    let receiver: RunningReceiver;
    try {
      receiver = await serve((call, inv) => current(call, inv), { port, host, hosts: [host], verify, requireIdentity, beside, answer, use });
    } catch (refusal) {
      await hosted.dispose();
      throw refusal;
    }
    this.stopOnSignal(receiver, () => hosted);
    const origin = `http://${host.includes(':') ? `[${host}]` : host}:${receiver.port}`;
    this.ui.step(`${running === undefined ? 'app' : `process ${running}`} served — POST ${origin}/_fougere/call`);
    for (const [name, options] of Object.entries(hosted.protocols)) {
      const mountedAt = Protocols.resolve(name).mountedAt?.(options);
      if (mountedAt !== undefined) this.ui.info(`${name} under ${origin}${mountedAt}`);
    }
    this.ui.info(requireIdentity ? 'signed calls only (FOUGERE_ROOT_KEY is set)' : 'unsigned calls accepted — no FOUGERE_ROOT_KEY');

    if (hosting.watched.length === 0) {
      this.ui.info('Ctrl-C to stop.');

      return;
    }

    const reload = async (): Promise<void> => {
      const started = Date.now();
      let next: App;
      let replaced = 0;
      try {
        next = await Registry.reloading(() => hosting.boot(), () => { replaced += 1; });
      } catch (error) {
        this.ui.error(`reload refused — ${(error as Error).message}`);

        return;
      }
      const previous = hosted;
      hosted = next;
      current = createLocalRunner(next);
      this.ui.step(`reloaded in ${Date.now() - started} ms${replaced ? ` — ${replaced} answer(s) re-registered` : ''}`);
      await previous.drain(DRAIN_MS).catch((e) => this.ui.info(`drain: ${(e as Error).message}`));
      await previous.dispose();
    };

    let settling: NodeJS.Timeout | undefined;
    let watched = 0;

    for (const path of hosting.watched) {
      try {
        watch(path, { recursive: true }, () => {
          clearTimeout(settling);
          settling = setTimeout(() => { void reload(); }, SETTLE_MS);
        });
        watched++;
      } catch {
      }
    }

    this.ui.info(`watching ${watched} path(s) — Ctrl-C to stop.`);
  }

  /** The first signal lets the running calls finish, a second one stops at once. */
  private stopOnSignal(receiver: RunningReceiver, hosted: () => App): void {
    const stop = async (): Promise<void> => {
      const app = hosted();
      await app.drain(DRAIN_MS).then(() => receiver.close(), (late: Error) => this.ui.warn(late.message));
      await app.dispose();
      process.exit(0);
    };

    for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => { void stop(); });
  }

  /** The project `fougere build` wrote, booted by Node: `@fronds/<name>` resolves through the table it left. */
  protected async hosting(root: string, running: string | undefined): Promise<Hosting> {
    const built = resolve(root, BUILD_DIRECTORY);
    if (!appOptionsFileIn(built)) {
      throw new Error(`Nothing built in ${BUILD_DIRECTORY}/. Run \`fougere build\` first — or \`fougere dev${running === undefined ? '' : ` ${running}`}\` to run the sources.`);
    }
    const table = JSON.parse(readFileSync(join(built, ALIASES), 'utf8')) as Record<string, string>;
    registerFrondAliases(Object.fromEntries(Object.entries(table).map(([alias, dir]) => [alias, join(built, dir)])));
    const { bootApp } = await import('@fougere/defaults');

    return { boot: () => bootApp(root, { process: running, built }), watched: [] };
  }
}
