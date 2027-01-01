/** Why a request got no answer, as Node and Bun each say it. */
export class RequestFailure {
  private static readonly NOT_SENT = [
    'ECONNREFUSED',
    'ENOTFOUND',
    'EAI_AGAIN',
    'ConnectionRefused',
  ];

  private static readonly CLOSED = ['ECONNRESET', 'UND_ERR_SOCKET'];

  readonly message: string;

  private readonly code: string;

  constructor(readonly error: unknown) {
    const { code, cause, message } = (error ?? {}) as {
      code?: unknown;
      cause?: { code?: unknown };
      message?: string;
    };
    this.code = String(cause?.code ?? code);
    this.message = message ?? String(error);
  }

  isTimeout(): boolean {
    return (
      this.error instanceof DOMException &&
      ['TimeoutError', 'AbortError'].includes(this.error.name)
    );
  }

  /** Nothing reached the far side, so nothing ran there. */
  isUnsent(): boolean {
    return RequestFailure.NOT_SENT.includes(this.code);
  }

  /** The far side closed the connection: the request may have been read. */
  isClosure(): boolean {
    return RequestFailure.CLOSED.includes(this.code);
  }
}
