import {
  BadGatewayError,
  GatewayTimeoutError,
  BodyLimit,
  PayloadTooLargeError,
  RPC_ADDRESS,
  ServiceUnavailableError,
  type FougereError,
  type FrondCall,
  type InvocationContext,
} from '@fougere/core/contract';
import { CALL_PATH } from '../callPath.js';
import { frameCall } from './frameCall.js';
import type { HttpTransportOptions } from './HttpTransportOptions.js';
import { RequestFailure } from './RequestFailure.js';
import { RpcAnswer } from './RpcAnswer.js';

/** The calls sent to one process, each a POST. */
export class HttpTransport {
  private readonly url: string;

  private lastId = 0;

  constructor(
    private readonly baseUrl: string,
    private readonly options: HttpTransportOptions = {},
  ) {
    this.url = `${baseUrl.replace(/\/$/, '')}${CALL_PATH}`;
  }

  async send(call: FrondCall, invocation: InvocationContext): Promise<unknown> {
    const body = JSON.stringify(
      frameCall(call, await this.signed(call, invocation), ++this.lastId),
    );
    if (new TextEncoder().encode(body).byteLength > BodyLimit.frameBytes)
      throw this.tooLarge(call);

    const { status, isOk, text } = await this.post(call, body);
    if (status === 413) throw this.tooLarge(call);
    if (!isOk) throw this.badGateway(call, `HTTP ${status}`);

    return new RpcAnswer(this.parsed(text, call), call).result();
  }

  /** The state travels inside the signature where there is one, and only there. */
  private async signed(
    call: FrondCall,
    invocation: InvocationContext,
  ): Promise<InvocationContext> {
    const {
      caller: _caller,
      fromAnotherProcess: _fromAnotherProcess,
      ...sent
    } = invocation;
    if (!this.options.sign) return sent;

    return {
      ...sent,
      state: {},
      identity: await this.options.sign({ ...call, ...invocation }),
    };
  }

  private async post(
    call: FrondCall,
    body: string,
    attempt = 0,
  ): Promise<{ status: number; isOk: boolean; text: string }> {
    try {
      const response = await (this.options.fetch ?? fetch)(this.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      return { status: response.status, isOk: response.ok, text: await response.text() };
    } catch (error) {
      const failure = new RequestFailure(error);
      const mayAsk =
        failure.isUnsent() ||
        (failure.isClosure() && call.address === RPC_ADDRESS && call.op === 'discover');
      if (mayAsk && attempt < (this.options.retries ?? 1))
        return this.post(call, body, attempt + 1);

      throw this.failureOf(call, failure);
    }
  }

  private parsed(text: string, call: FrondCall): unknown {
    try {
      return JSON.parse(text);
    } catch {
      throw this.badGateway(call, 'non-JSON');
    }
  }

  private get timeoutMs(): number {
    return this.options.timeoutMs ?? 10_000;
  }

  /** The address of the far side stays in the cause, since a browser may read the message. */
  private failureOf({ address, op }: FrondCall, failure: RequestFailure): FougereError {
    if (failure.isTimeout()) {
      return new GatewayTimeoutError(
        `${address}.${op} timed out after ${this.timeoutMs}ms`,
        {
          address,
          operation: op,
          cause: new Error(`${this.baseUrl} did not answer in ${this.timeoutMs}ms`),
        },
      );
    }

    return new ServiceUnavailableError(
      `${address}.${op}: the process serving it is unreachable`,
      {
        address,
        operation: op,
        cause: new Error(`${this.baseUrl} unreachable: ${failure.message}`, {
          cause: failure.error,
        }),
      },
    );
  }

  private badGateway({ address, op }: FrondCall, answer: string): BadGatewayError {
    return new BadGatewayError(
      `${address}.${op}: the receiver answered ${answer} — not a Fougere receiver?`,
      {
        address,
        operation: op,
        cause: new Error(`${this.baseUrl} answered ${answer}`),
      },
    );
  }

  private tooLarge({ address, op }: FrondCall): PayloadTooLargeError {
    return new PayloadTooLargeError(
      `${address}.${op} carries more than the ${BodyLimit.bytes} bytes a caller may send (maxBodyBytes).`,
      {
        address,
        operation: op,
        cause: new Error(`refused for ${this.baseUrl}`),
      },
    );
  }
}
