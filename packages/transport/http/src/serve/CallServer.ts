import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import { NodeRequest, sendNodeResponse } from 'srvx/node';
import { Logger, BodyLimit, type Transport } from '@fougere/core';
import { CALL_PATH } from '../callPath.js';
import { handleRpc } from '../handleRpc.js';
import { HttpExchange } from '../jsonrpc/HttpExchange.js';
import type { RunningReceiver } from './RunningReceiver.js';
import type { ServeOptions } from './ServeOptions.js';

/** What a frond binds when nobody says otherwise. */
export const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '::1'];

const log = new Logger('serve');

/** A Node server that answers the calls of other processes, and hands `beside` every other request. */
export class CallServer {
  private readonly hosts: readonly string[];

  private readonly host: string | undefined;

  private readonly beside: (request: Request) => Promise<Response>;

  constructor(
    private readonly runner: Transport,
    private readonly options: ServeOptions = {},
  ) {
    this.hosts = options.hosts ?? LOOPBACK_HOSTS;
    this.host = options.host ?? this.hosts[0];
    this.beside = (options.use ?? []).reduceRight<
      (request: Request) => Promise<Response>
    >(
      (next, middleware) => async (request) => middleware(request, () => next(request)),
      async (request) =>
        (await options.beside?.(request)) ?? new Response(null, { status: 404 }),
    );
  }

  async start(): Promise<RunningReceiver> {
    this.refuseHost();
    const server = createServer((request, response) => {
      void this.answer(request, response).catch((failure: unknown) => {
        if (!response.destroyed) log.error('a request could not be answered', failure);
        response.destroy();
      });
    });
    server.requestTimeout = this.options.requestTimeoutMs ?? 15_000;

    return {
      port: await this.listen(server),
      close: () =>
        new Promise((resolve, reject) => {
          server.close((failure) => (failure ? reject(failure) : resolve()));
        }),
    };
  }

  private refuseHost(): void {
    if (this.hosts.length === 0)
      throw new Error(
        '`hosts` is empty: give the receiver at least one host to listen on.',
      );

    if (this.host === undefined || !this.hosts.includes(this.host)) {
      throw new Error(
        `The receiver cannot listen on '${this.host}', which is not in \`hosts\` (${this.hosts.join(', ')}). Add it there.`,
      );
    }

    if (
      LOOPBACK_HOSTS.includes(this.host) ||
      this.options.verify ||
      this.options.allowUnsigned
    )
      return;

    throw new Error(
      `A receiver on '${this.host}' can be reached from other machines and would trust any caller.\n` +
        '  - `fougere keys` once, then inject FOUGERE_ROOT_KEY here (and `fougere grant <frond>` for each caller), or\n' +
        '  - keep it on loopback, or\n' +
        '  - pass `allowUnsigned: true` if a mesh or an ingress already authenticated the caller.',
    );
  }

  private listen(server: Server): Promise<number> {
    return new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(this.options.port ?? 0, this.host, () => {
        const address = server.address();
        resolve(typeof address === 'object' && address !== null ? address.port : 0);
      });
    });
  }

  private async answer(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    if (
      request.method !== 'POST' ||
      request.url !== CALL_PATH ||
      this.isOfPage(request)
    ) {
      await sendNodeResponse(
        response,
        await this.answerBeside(new NodeRequest({ req: request, res: response })),
      );

      return;
    }

    const exchange = new HttpExchange(BodyLimit.frameBytes, (message) =>
      handleRpc(this.runner, message, this.options),
    );
    const { status, body } = await exchange.answer((reader) =>
      reader.text(request, request.headers['content-length']),
    );
    response.writeHead(status, { 'content-type': 'application/json' }).end(body);
  }

  private async answerBeside(request: Request): Promise<Response> {
    try {
      return await this.beside(request);
    } catch (failure) {
      log.error('a request beside the calls failed', failure);

      return Response.json({ message: 'Internal error' }, { status: 500 });
    }
  }

  /**
   * A browser calls for whoever is signed in, whom its cookie names and `beside` reads; a process says who it is itself.
   * Where calls are signed, one that is not stays refused, whoever sends it.
   */
  private isOfPage({ headers }: IncomingMessage): boolean {
    return (
      !this.options.verify &&
      (headers.origin !== undefined || headers.cookie !== undefined)
    );
  }
}
