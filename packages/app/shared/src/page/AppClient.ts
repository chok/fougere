import {
  FougereError,
  OutputView,
  RPC_ADDRESS,
  ServiceUnavailableError,
  type FrondCall,
} from '@fougere/core/contract';
import {
  CALL_PATH,
  frameCall,
  unframeResponse,
  type RpcResponse,
} from '@fougere/transport-http/client';
import { AnswerSchemas } from './AnswerSchemas.js';
import type { CallInput } from './CallInput.js';
import type { Fetcher } from './Fetcher.js';

const DISCOVER: FrondCall = { address: RPC_ADDRESS, op: 'discover' };

/**
 * Sends the calls of a page to the app, and reads each answer by the schema the app publishes, so a date is a `Date`.
 * Whatever fails is a `FougereError`: the app's refusal, or `ServiceUnavailableError` when nothing answered.
 */
export class AppClient {
  private static nextId = 1;

  private readonly schemas: AnswerSchemas;

  constructor(
    private readonly fetcher: Fetcher,
    private readonly endpoint: string = CALL_PATH,
  ) {
    this.schemas = AnswerSchemas.at(endpoint);
  }

  async send(call: FrondCall, input?: CallInput): Promise<unknown> {
    try {
      const answer = await this.post(call, input);

      return call.address === RPC_ADDRESS
        ? this.readingOf(call, answer)
        : await this.decode(call, answer);
    } catch (failure) {
      if (failure instanceof FougereError) throw failure;
      const message = FougereError.from(failure).message;
      throw new ServiceUnavailableError(message, {
        address: call.address,
        operation: call.op,
        cause: failure,
      });
    }
  }

  private readingOf(call: FrondCall, answer: unknown): unknown {
    if (call.op === DISCOVER.op) this.schemas.learn(answer);

    return answer;
  }

  private async decode(call: FrondCall, answer: unknown): Promise<unknown> {
    const contract = await this.schemas.contractOf(call, () => this.post(DISCOVER));

    return OutputView.decode(contract, answer);
  }

  private async post(call: FrondCall, input?: CallInput): Promise<unknown> {
    const invocation = { params: {}, query: {}, input: undefined, state: {}, ...input };
    const response = await this.fetcher<RpcResponse>(this.endpoint, {
      method: 'POST',
      body: frameCall(call, invocation, AppClient.nextId++),
    });

    return unframeResponse(response, call);
  }
}
