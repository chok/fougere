import {
  BadGatewayError,
  ErrorParser,
  FougereError,
  type FrondCall,
} from '@fougere/core/contract';
import type { RpcErrorShape } from '../jsonrpc/RpcErrorShape.js';

/** What came back for one call: its result, or the error the far side threw, under its own class. */
export class RpcAnswer {
  constructor(
    private readonly response: unknown,
    private readonly call: FrondCall,
  ) {}

  result(): unknown {
    const { response } = this;
    if (
      !response ||
      typeof response !== 'object' ||
      !('result' in response || 'error' in response)
    ) {
      throw this.refusal(
        'Answered neither a result nor an error — not a Fougere receiver?',
      );
    }
    if ('error' in response)
      throw this.errorOf(response.error as Partial<RpcErrorShape> | null);

    return response.result;
  }

  private errorOf(error: Partial<RpcErrorShape> | null): FougereError {
    if (!error || typeof error !== 'object')
      return this.refusal('Answered an error that is not a JSON-RPC error object');
    const { code, message, data } = error;
    if (data === undefined)
      return new FougereError(`${message} (rpc ${code})`, {
        address: this.call.address,
        operation: this.call.op,
      });
    if (typeof (data as { code?: unknown } | null)?.code !== 'string')
      return this.refusal(`Answered an error no Fougere app writes: ${message}`);

    return ErrorParser.parse(data);
  }

  private refusal(message: string): BadGatewayError {
    return new BadGatewayError(message, {
      address: this.call.address,
      operation: this.call.op,
    });
  }
}
