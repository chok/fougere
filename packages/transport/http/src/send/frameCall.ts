import type { FrondCall, InvocationContext } from '@fougere/core/contract';
import type { RpcRequest } from '../jsonrpc/RpcRequest.js';

/** A call as a JSON-RPC request, for a transport of your own. */
export function frameCall(
  { address, op }: FrondCall,
  invocation: InvocationContext,
  id: number,
): RpcRequest {
  return { jsonrpc: '2.0', id, method: `${address}.${op}`, params: invocation };
}
