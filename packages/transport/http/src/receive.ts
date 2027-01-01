import { BodyLimit, type Transport } from '@fougere/core/contract';
import { CALL_PATH } from './callPath.js';
import { handleRpc, type ReceiveOptions } from './handleRpc.js';
import { HttpExchange } from './jsonrpc/HttpExchange.js';

export interface ReceiveHttpOptions extends ReceiveOptions {
  /** The path this facade answers. Default: `/_fougere/call`. */
  path?: string;
  /** Take unsigned calls, deliberately. */
  allowUnsigned?: boolean;
}

/** Answers the calls of other processes from a Web-standard `Request`, a Worker's for one. */
export function receive(
  runner: Transport,
  { path = CALL_PATH, allowUnsigned, ...options }: ReceiveHttpOptions = {},
): (request: Request) => Promise<Response> {
  if (!options.verify && !allowUnsigned) {
    throw new Error(
      'This receiver would trust any caller. Pass `verify` (see `CallEnvelope.verify`, `fougere keys`, `fougere grant`),\n' +
        '  or `allowUnsigned: true` for local development or behind a proxy that already checks callers.',
    );
  }

  return async (request) => {
    if (request.method !== 'POST' || new URL(request.url).pathname !== path)
      return new Response(null, { status: 404 });

    return new HttpExchange(BodyLimit.frameBytes, (message) =>
      handleRpc(runner, message, options),
    ).respond(request);
  };
}

export { HttpExchange } from './jsonrpc/HttpExchange.js';
export { PageDoor } from './door/PageDoor.js';
export type { PageDoorOptions } from './door/PageDoorOptions.js';
