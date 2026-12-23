/** Sending half — frame the call, POST it, unframe the result. */
import { errorFrom, FougereError, maxBodyBytes, maxFrameBytes, RPC_ADDRESS, type Transport, type FrondCall, type InvocationContext, type SignedCall, BadGatewayError, GatewayTimeoutError, ServiceUnavailableError, PayloadTooLargeError } from '@fougere/core/contract';
import type { RpcErrorShape } from './jsonrpc/RpcErrorShape.js';
import type { RpcRequest } from './jsonrpc/RpcRequest.js';
import type { RpcResponse } from './jsonrpc/RpcResponse.js';
export type { RpcResponse } from './jsonrpc/RpcResponse.js';

/** Frame a call as a JSON-RPC request. */
export function frameCall(call: FrondCall, invocation: InvocationContext, id: number): RpcRequest {
  return { jsonrpc: '2.0', id, method: `${call.address}.${call.op}`, params: invocation };
}

/** Unframe a JSON-RPC response — the result, or the revived FougereError thrown. */
export function unframeResponse(response: unknown, call: FrondCall): unknown {
  if (!response || typeof response !== 'object' || !('result' in response || 'error' in response)) {
    throw new BadGatewayError(
      'Answered neither a result nor an error — not a Fougere receiver?',
      { address: call.address, operation: call.op },
    );
  }
  if ('error' in response) {
    const error = response.error as Partial<RpcErrorShape> | null;
    if (!error || typeof error !== 'object') {
      throw new BadGatewayError('Answered an error that is not a JSON-RPC error object', { address: call.address, operation: call.op });
    }
    if (error.data !== undefined) throw errorFrom(error.data);
    throw new FougereError(`${error.message} (rpc ${error.code})`, { address: call.address, operation: call.op });
  }

  return response.result;
}

export interface HttpTransportOptions {
  /** Abort a call after this long. A timed-out call may have executed — it is never retried. */
  timeoutMs?: number;
  /** Extra attempts when the request never left, or when a connection closed on the reading of a card, which may be asked twice. */
  retries?: number;
  /** Signs the state this transport sends, so the receiver can check it. */
  sign?: (call: SignedCall) => Promise<string>;
  /** Who performs the request. */
  fetch?: (input: string, init: RequestInit) => Promise<Response>;
}

const CONNECTION_FAILURES = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN']);
const CONNECTION_CLOSURES = new Set(['ECONNRESET', 'UND_ERR_SOCKET']);

export function createHttpTransport(baseUrl: string, options: HttpTransportOptions = {}): Transport {
  const url = `${baseUrl.replace(/\/$/, '')}/_fougere/call`;
  const send = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const retries = options.retries ?? 1;
  let nextId = 1;

  return async (call, invocation) => {
    const { caller: _established, fromAnotherProcess: _received, ...forwarded } = invocation;
    const sent = options.sign
      ? { ...forwarded, state: {}, identity: await options.sign({ ...call, ...invocation }) }
      : forwarded;
    const request = frameCall(call, sent, nextId++);
    const body = JSON.stringify(request);
    if (new TextEncoder().encode(body).byteLength > maxFrameBytes()) throw tooLarge(call, baseUrl);

    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await send(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (err) {
        if (isTimeout(err)) {
          throw new GatewayTimeoutError(
            `${call.address}.${call.op} timed out after ${timeoutMs}ms`,
            { cause: new Error(`${baseUrl} did not answer in ${timeoutMs}ms`), address: call.address, operation: call.op },
          );
        }
        if (attempt < retries && (isConnectionFailure(err) || (isDiscover(call) && isConnectionClosed(err)))) continue;
        throw new ServiceUnavailableError(
          `${call.address}.${call.op}: the process serving it is unreachable`,
          { address: call.address, operation: call.op, cause: new Error(`${baseUrl} unreachable: ${(err as Error)?.message ?? err}`, { cause: err }) },
        );
      }

      if (res.status === 413) throw tooLarge(call, baseUrl);
      if (!res.ok) {
        throw new BadGatewayError(
          `${call.address}.${call.op}: the receiver answered HTTP ${res.status} — not a Fougere receiver?`,
          { cause: new Error(`${baseUrl} answered HTTP ${res.status}`), address: call.address, operation: call.op },
        );
      }

      let response: RpcResponse;
      try {
        response = (await res.json()) as RpcResponse;
      } catch {
        throw new BadGatewayError(
          `${call.address}.${call.op}: the receiver answered non-JSON`,
          { cause: new Error(`${baseUrl} answered non-JSON`), address: call.address, operation: call.op },
        );
      }

      return unframeResponse(response, call);
    }
  };
}

function tooLarge(call: FrondCall, baseUrl: string): FougereError {
  return new PayloadTooLargeError(
    `${call.address}.${call.op} carries more than the ${maxBodyBytes()} bytes a caller may send (maxBodyBytes).`,
    { cause: new Error(`refused for ${baseUrl}`), address: call.address, operation: call.op },
  );
}

function isTimeout(err: unknown): boolean {
  return err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError');
}

function codeOf(err: unknown): string {
  return String((err as { cause?: { code?: string } })?.cause?.code);
}

function isConnectionFailure(err: unknown): boolean {
  return CONNECTION_FAILURES.has(codeOf(err));
}

/** The far side closed an idle connection as the request left on it: it may have been read. */
function isConnectionClosed(err: unknown): boolean {
  return CONNECTION_CLOSURES.has(codeOf(err));
}

function isDiscover({ address, op }: FrondCall): boolean {
  return address === RPC_ADDRESS && op === 'discover';
}
