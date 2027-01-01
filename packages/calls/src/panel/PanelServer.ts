import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { App } from '@fougere/core';
import { page } from './pageFile.js';
import type { Recording } from '../Recording.js';
import { PanelSource, type PanelEvents } from './PanelSource.js';

/**
 * The page and what it reads, on a port of this machine. An app started again takes the place of the one before
 * under the same port, so an open tab goes on.
 */
export class PanelServer {
  private static readonly HOST = '127.0.0.1';

  private static readonly BEAT_MS = 1_000;

  /** The names this machine has for itself: another is a site that points its own at it, to read what is here. */
  private static readonly OWN_NAMES: ReadonlySet<string> = new Set([
    '127.0.0.1',
    'localhost',
    '[::1]',
  ]);

  private static readonly byPort = new Map<number, Promise<PanelServer>>();

  private readonly sources: PanelSource[] = [];

  private readonly tabs = new Set<ServerResponse>();

  private readonly server: Server = createServer((request, response) =>
    this.answer(request, response),
  );

  private beat: NodeJS.Timeout | undefined;

  private stopWatching: (() => void) | undefined;

  private constructor(private readonly askedPort: number) {}

  /** Shows an app on this port, `0` being a free one, and answers how to take it off. */
  static async open(
    app: App,
    recording: Recording,
    port: number,
  ): Promise<() => Promise<void>> {
    const server = await PanelServer.on(port);
    const source = new PanelSource(app, recording);
    server.show(source);

    return () => server.leave(source);
  }

  /** The one that listens on this port, started when none does. */
  private static async on(port: number): Promise<PanelServer> {
    const known = PanelServer.byPort.get(port);
    if (known) return known;

    const starting = new PanelServer(port).listen();
    if (port !== 0) PanelServer.byPort.set(port, starting);

    return starting;
  }

  get url(): string {
    return `http://${PanelServer.HOST}:${(this.server.address() as { port: number }).port}`;
  }

  /** Shows this app, the ones before it staying until they are taken off. */
  show(source: PanelSource): void {
    this.sources.push(source);
    this.follow();
  }

  /** Takes an app off, and closes with the last one. */
  async leave(source: PanelSource): Promise<void> {
    const wasShown = this.sources.at(-1) === source;
    this.sources.splice(this.sources.indexOf(source), 1);
    if (this.sources.length === 0) return this.close();
    if (wasShown) this.follow();
  }

  /** The port asked when it is free; another process may hold it, since two of them may read one config. */
  private async listen(): Promise<this> {
    await this.bind(this.askedPort).catch((refusal: NodeJS.ErrnoException) => {
      if (refusal.code !== 'EADDRINUSE') throw refusal;

      return this.bind(0);
    });
    this.beat = setInterval(() => this.tellVitals(), PanelServer.BEAT_MS);
    this.beat.unref();
    console.log(`  panel  ${this.url}`);

    return this;
  }

  private bind(port: number): Promise<void> {
    return new Promise((ready, refuse) => {
      this.server.once('error', refuse);
      this.server.listen(port, PanelServer.HOST, () => {
        this.server.off('error', refuse);
        ready();
      });
    });
  }

  private async close(): Promise<void> {
    PanelServer.byPort.delete(this.askedPort);
    clearInterval(this.beat);
    this.stopWatching?.();
    for (const tab of this.tabs) tab.end();
    await new Promise<void>((closed) => this.server.close(() => closed()));
  }

  private get source(): PanelSource {
    return this.sources.at(-1)!;
  }

  /** Every open tab starts over on the app that is shown now. */
  private follow(): void {
    this.stopWatching?.();
    this.stopWatching = this.source.follow((name, data) => this.tell(name, data));
    if (this.tabs.size > 0) this.tell('app', this.source.snapshot());
  }

  private tellVitals(): void {
    if (this.tabs.size > 0) this.tell('vitals', this.source.vitals());
  }

  private tell<Name extends keyof PanelEvents>(
    name: Name,
    data: PanelEvents[Name],
  ): void {
    for (const tab of this.tabs) this.write(tab, name, data);
  }

  private write<Name extends keyof PanelEvents>(
    tab: ServerResponse,
    name: Name,
    data: PanelEvents[Name],
  ): void {
    tab.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  private answer(request: IncomingMessage, response: ServerResponse): void {
    if (!this.isFromHere(request))
      return void response
        .writeHead(403, { 'content-type': 'text/plain' })
        .end('This panel answers this machine alone.\n');

    switch (new URL(request.url ?? '/', this.url).pathname) {
      case '/':
        return void response
          .writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
          .end(page);
      case '/events':
        return this.open(request, response);
      case '/shape.json':
        return void response
          .writeHead(200, { 'content-type': 'application/json' })
          .end(JSON.stringify(this.source.shape()));
      default:
        return void response
          .writeHead(404, { 'content-type': 'text/plain' })
          .end('Not found.\n');
    }
  }

  private isFromHere({ headers }: IncomingMessage): boolean {
    return PanelServer.OWN_NAMES.has((headers.host ?? '').replace(/:\d+$/, ''));
  }

  private open(request: IncomingMessage, tab: ServerResponse): void {
    tab.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      connection: 'keep-alive',
    });
    this.write(tab, 'app', this.source.snapshot());
    this.tabs.add(tab);
    request.on('close', () => this.tabs.delete(tab));
  }
}
