import {
  BadRequestError,
  type DoorOutcome,
  type FrondCall,
  type InvocationContext,
} from '@fougere/core/contract';
import { APP_ERROR, INVALID_REQUEST } from './RpcErrorShape.js';
import type { RpcRequest } from './RpcRequest.js';
import type { RpcResponse } from './RpcResponse.js';
import { SentInvocation } from './SentInvocation.js';

/** One JSON-RPC 2.0 message as it arrived: the call it asks for, and the response its outcome makes. */
export class RpcMessage {
  private readonly request: Partial<RpcRequest>;

  constructor(raw: unknown) {
    this.request = raw ?? {};
  }

  /** The operation it names and what it sends, or a refusal saying what is wrong with it. */
  call(): FrondCall & { sent: Partial<InvocationContext> } {
    const defect = this.defect();
    if (defect !== undefined) throw new BadRequestError(defect);
    const method = this.request.method!;
    const dot = method.indexOf('.');
    const call = { address: method.slice(0, dot), op: method.slice(dot + 1) };

    return { ...call, sent: new SentInvocation(this.request.params, call).read() };
  }

  response(outcome: DoorOutcome): RpcResponse {
    const id = this.id();
    if ('answered' in outcome) return { jsonrpc: '2.0', id, result: outcome.answered };
    if (this.defect() !== undefined)
      return {
        jsonrpc: '2.0',
        id,
        error: { code: INVALID_REQUEST, message: outcome.refused.message },
      };
    const data = outcome.refused.toJSON();

    return {
      jsonrpc: '2.0',
      id,
      error: { code: APP_ERROR, message: data.message, data },
    };
  }

  private id(): string | number | null {
    const { id } = this.request;

    return typeof id === 'number' || typeof id === 'string' ? id : null;
  }

  /** Why it is no JSON-RPC call, `undefined` when it is one. */
  private defect(): string | undefined {
    const { jsonrpc, method } = this.request;
    if (jsonrpc !== '2.0' || typeof method !== 'string' || this.id() === null)
      return 'Invalid JSON-RPC 2.0 request';

    return /^[^.]+\../.test(method)
      ? undefined
      : `Invalid method '${method}' — expected 'address.op'`;
  }
}
