import { ErrorCode } from './ErrorCode.js';
import { FougereError } from './FougereError.js';

export type Body = ReadableStream<Uint8Array> | AsyncIterable<Uint8Array> | null | undefined;

/** Reads a body up to a size and refuses the rest: on its declared length first, then while counting. */
export class BodyReader {
  constructor(private readonly max: number) {}

  async text(body: Body, declared?: string | null): Promise<string> {
    this.refuseLarger(Number(declared));
    if (!body) return '';

    const decoder = new TextDecoder();
    let text = '';
    let size = 0;
    for await (const chunk of 'getReader' in body ? this.chunksOf(body) : body) {
      size += chunk.byteLength;
      this.refuseLarger(size);
      text += decoder.decode(chunk, { stream: true });
    }

    return text + decoder.decode();
  }

  /** Streamed wherever the runtime hands `Request.body` over. */
  async textOf(request: Request): Promise<string> {
    const declared = request.headers.get('content-length');
    if (request.body !== undefined) return this.text(request.body, declared);

    this.refuseLarger(Number(declared));
    const bytes = await request.arrayBuffer();
    this.refuseLarger(bytes.byteLength);

    return new TextDecoder().decode(bytes);
  }

  /** No body reads as `undefined`, and another type than JSON is refused. */
  async jsonOf(request: Request): Promise<unknown> {
    if (request.body === null || request.headers.get('content-length') === '0') return undefined;

    const text = await this.textOf(request);
    if (!text) return undefined;
    this.refuseOtherThanJson(request.headers.get('content-type') ?? '');

    try {
      return JSON.parse(text);
    } catch (cause) {
      throw new FougereError({ code: ErrorCode.BAD_REQUEST, message: 'The body is not valid JSON.', cause });
    }
  }

  /** A Web stream is read through its reader, which every runtime has, and cancelled when left early. */
  private async* chunksOf(body: ReadableStream<Uint8Array>): AsyncIterable<Uint8Array> {
    const reader = body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        yield value;
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
  }

  private refuseLarger(size: number): void {
    if (!(size > this.max)) return;

    throw new FougereError({
      code: ErrorCode.PAYLOAD_TOO_LARGE,
      message: `The body is larger than ${this.max} bytes. Send less, or raise maxBodyBytes in fougere.config.ts.`,
    });
  }

  private refuseOtherThanJson(contentType: string): void {
    if (contentType.toLowerCase().includes('json')) return;

    throw new FougereError({
      code: ErrorCode.UNSUPPORTED_MEDIA_TYPE,
      message: `The body is sent as ${contentType || 'no declared type'}. Send it as application/json.`,
    });
  }
}
