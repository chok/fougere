import {
  FougereError,
  type Door,
  type DoorOutcome,
  type Transport,
} from '@fougere/core/contract';
import type { RpcCall } from '../jsonrpc/RpcCall.js';
import { RpcMessage } from '../jsonrpc/RpcMessage.js';
import type { RpcResponse } from '../jsonrpc/RpcResponse.js';

/** The door of the call envelope: one JSON-RPC message in, one out; who may send what is each one's to say. */
export abstract class RpcDoor implements Door<unknown, RpcCall, RpcResponse> {
  readonly name = 'rpc';

  constructor(private readonly runner: Transport) {}

  abstract decode(raw: unknown): Promise<RpcCall>;

  async run({ address, op, invocation }: RpcCall): Promise<unknown> {
    try {
      return await this.runner({ address, op }, invocation);
    } catch (failure) {
      if (failure instanceof FougereError) throw failure;
      throw new FougereError((failure as Error)?.message ?? 'Internal error', {
        address,
        operation: op,
        cause: failure,
      });
    }
  }

  encode(outcome: DoorOutcome, raw: unknown): RpcResponse {
    return new RpcMessage(raw).response(outcome);
  }
}
