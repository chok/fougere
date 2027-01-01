import {
  BodyReader,
  ErrorParser,
  FougereError,
  PayloadTooLargeError,
  toPublicError,
} from '@fougere/core/contract';
import { PARSE_ERROR } from './RpcErrorShape.js';
import { RpcMessage } from './RpcMessage.js';
import type { RpcResponse } from './RpcResponse.js';

/** One call over HTTP: a body read up to a size, what it asks run, and the body that answers it. */
export class HttpExchange {
  constructor(
    private readonly maxBytes: number,
    private readonly run: (message: unknown) => Promise<RpcResponse>,
  ) {}

  /** For a host that hands a `Request`; `headers` are read once the call has run. */
  async respond(request: Request, headers: Headers = new Headers()): Promise<Response> {
    const { status, body } = await this.answer((reader) => reader.textOf(request));
    headers.set('content-type', 'application/json');

    return new Response(body, { status, headers });
  }

  /** For a host that reads its own stream. */
  async answer(
    read: (reader: BodyReader) => Promise<string>,
  ): Promise<{ status: number; body: string }> {
    let message: unknown;
    try {
      message = JSON.parse(await read(new BodyReader(this.maxBytes)));
    } catch (failure) {
      return HttpExchange.unreadable(failure);
    }

    return { status: 200, body: this.written(await this.run(message), message) };
  }

  private written(response: RpcResponse, message: unknown): string {
    try {
      return JSON.stringify(response);
    } catch (cause) {
      const received = new RpcMessage(message);
      const { address, op } = received.call();
      const failure = new FougereError('The answer cannot be written as JSON.', {
        address,
        operation: op,
        cause,
      });

      return JSON.stringify(
        received.response({ refused: ErrorParser.parse(toPublicError(failure)) }),
      );
    }
  }

  private static unreadable(failure: unknown): { status: number; body: string } {
    if (failure instanceof PayloadTooLargeError)
      return { status: 413, body: JSON.stringify({ message: 'Payload too large' }) };
    if (!(failure instanceof SyntaxError))
      return {
        status: 400,
        body: JSON.stringify({ message: 'The body stopped before its end' }),
      };

    return {
      status: 200,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: PARSE_ERROR, message: 'Parse error' },
      }),
    };
  }
}
