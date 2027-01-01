import type { SpanContext } from './SpanContext.js';

/** `traceparent` — the one form a trace takes between two processes (W3C Trace Context). */
export class Traceparent {
  private static readonly FORMAT = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/;

  /** The header a caller writes so the other side joins this trace. */
  static write({ traceId, spanId, sampled }: SpanContext): string {
    return `00-${traceId}-${spanId}-${sampled ? '01' : '00'}`;
  }

  /** The step a header names; a malformed one is ignored, never fatal. */
  static read(header: unknown): SpanContext | undefined {
    const [, traceId, spanId, flags] =
      (typeof header === 'string' && Traceparent.FORMAT.exec(header.trim())) || [];
    if (
      !traceId ||
      !spanId ||
      !flags ||
      Traceparent.isZero(traceId) ||
      Traceparent.isZero(spanId)
    )
      return undefined;

    return { traceId, spanId, sampled: (parseInt(flags, 16) & 1) === 1 };
  }

  /** A trace id is 16 bytes and a span id 8, as the spec sizes them. */
  static id(bytes: 8 | 16): string {
    return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');
  }

  private static isZero(id: string): boolean {
    return /^0+$/.test(id);
  }
}
