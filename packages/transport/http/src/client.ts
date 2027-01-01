import type { FrondCall, Transport } from '@fougere/core/contract';
import { HttpTransport } from './send/HttpTransport.js';
import type { HttpTransportOptions } from './send/HttpTransportOptions.js';
import { RpcAnswer } from './send/RpcAnswer.js';

/**
 * The transport that calls the process answering at `baseUrl`.
 * Ex: `createHttpTransport('http://127.0.0.1:4100')`.
 */
export function createHttpTransport(
  baseUrl: string,
  options: HttpTransportOptions = {},
): Transport {
  const transport = new HttpTransport(baseUrl, options);

  return (call, invocation) => transport.send(call, invocation);
}

/** The result a JSON-RPC response carries, or its error thrown, for a transport of your own. */
export function unframeResponse(response: unknown, call: FrondCall): unknown {
  return new RpcAnswer(response, call).result();
}

export { CALL_PATH } from './callPath.js';
export { frameCall } from './send/frameCall.js';
export type { HttpTransportOptions } from './send/HttpTransportOptions.js';
export type { RpcResponse } from './jsonrpc/RpcResponse.js';
