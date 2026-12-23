import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { NodeRequest, sendNodeResponse } from 'srvx/node';
import { BodyReader, Logger, PayloadTooLargeError, type Transport } from '@fougere/core';
import type { RpcResponse } from '../jsonrpc/RpcResponse.js';
import { handleRpc } from '../server.js';
import { maxFrameBytes, CALL_PATH, parseError, tooLarge } from '../policy.js';
import type { ServeOptions } from './ServeOptions.js';

const log = new Logger('serve');

export interface RunningReceiver {
  port: number;
  close(): Promise<void>;
}

/** What a frond binds when nobody says otherwise. */
export const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '::1'];

export function serve(runner: Transport, options: ServeOptions = {}): Promise<RunningReceiver> {
  const host = options.host ?? (options.hosts ?? LOOPBACK_HOSTS)[0];
  const refusal = whyNotHere(host, options);
  if (refusal) return Promise.reject(refusal);

  return listening(createServer(answering(runner, options)), host!, options);
}

function whyNotHere(host: string | undefined, options: ServeOptions): Error | undefined {
  const allowed = options.hosts ?? LOOPBACK_HOSTS;
  if (allowed.length === 0) {
    return new Error('`hosts` is empty: give the receiver at least one host to listen on.');
  }

  if (host === undefined || !allowed.includes(host)) {
    return new Error(
      `The receiver cannot listen on '${host}', which is not in \`hosts\` (${allowed.join(', ')}). Add it there.`,
    );
  }

  if (LOOPBACK_HOSTS.includes(host) || options.verify || options.allowUnsigned) return undefined;

  return new Error(
    `A receiver on '${host}' can be reached from other machines and would trust any caller.\n`
    + '  - `fougere keys` once, then inject FOUGERE_ROOT_KEY here (and `fougere grant <frond>` for each caller), or\n'
    + '  - keep it on loopback, or\n'
    + '  - pass `allowUnsigned: true` if a mesh or an ingress already authenticated the caller.',
  );
}

function besides(options: ServeOptions): (request: Request) => Promise<Response> {
  const inner = async (request: Request) => (await options.beside?.(request)) ?? new Response(null, { status: 404 });

  return (options.use ?? []).reduceRight<(request: Request) => Promise<Response>>(
    (next, middleware) => async (request) => middleware(request, () => next(request)),
    inner,
  );
}

function answering(runner: Transport, options: ServeOptions) {
  const besideOf = besides(options);

  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method !== 'POST' || req.url !== CALL_PATH || isPageCall(req, options)) {
      const response = await besideOf(new NodeRequest({ req, res })).catch((failure: unknown) => {
        log.error('a request beside the calls failed', failure);

        return Response.json({ message: 'Internal error' }, { status: 500 });
      });
      await sendNodeResponse(res, response);

      return;
    }

    let raw: string;
    try {
      raw = await new BodyReader(maxFrameBytes()).text(req, req.headers['content-length']);
    } catch (refused) {
      if (!(refused instanceof PayloadTooLargeError)) throw refused;
      res.writeHead(413, { 'content-type': 'application/json' }).end(JSON.stringify(tooLarge()));

      return;
    }

    let response: RpcResponse;
    try {
      response = await handleRpc(runner, JSON.parse(raw), options);
    } catch {
      response = parseError();
    }

    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(response));
  };
}

/**
 * A browser calls for whoever is signed in, whom its cookie names and `beside` reads; a process says who it is itself.
 * Where calls are signed, one that is not stays refused, whoever sends it.
 */
function isPageCall({ headers }: IncomingMessage, { beside, requireIdentity }: ServeOptions): boolean {
  return beside !== undefined && !requireIdentity && (headers.origin !== undefined || headers.cookie !== undefined);
}

function listening(server: Server, host: string, options: ServeOptions): Promise<RunningReceiver> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.requestTimeout = options.requestTimeoutMs ?? 15_000;
    server.listen(options.port ?? 0, host, () => {
      const address = server.address();

      resolve({
        port: typeof address === 'object' && address !== null ? address.port : 0,
        close: () => new Promise<void>((done, fail) => server.close((err) => (err ? fail(err) : done()))),
      });
    });
  });
}
