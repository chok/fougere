import type { FinishedSpan } from '../trace/FinishedSpan.js';
import { Otlp } from './Otlp.js';
import type { Resource } from './Resource.js';

/** Spans as OTLP writes them. */
export class SpanDocument {
  private static readonly KIND = { internal: 1, server: 2, client: 3 };

  private static readonly STATUS = { ok: 1, error: 2 };

  static fromSpans(resource: Resource, spans: readonly FinishedSpan[]): object {
    return Otlp.document('Spans', resource, { spans: spans.map(SpanDocument.span) });
  }

  private static span(this: void, span: FinishedSpan): object {
    const ended = Otlp.nanoseconds(span.startedAt + span.ms);

    return {
      traceId: span.traceId,
      spanId: span.spanId,
      ...(span.parentId && { parentSpanId: span.parentId }),
      name: `${span.address}.${span.operation}`,
      kind: SpanDocument.kindOf(span),
      attributes: Otlp.attributes({
        'rpc.system': 'fougere',
        'rpc.service': span.address,
        'rpc.method': span.operation,
        'fougere.address': span.address,
        'fougere.operation': span.operation,
        'fougere.crossing': span.crossing,
        'fougere.frond': span.frond,
        'fougere.caller_frond': span.callerFrond,
        'fougere.self_ms': span.selfMs,
        'fougere.statements': span.kind === 'operation' ? span.statements : undefined,
        'fougere.outcome': span.outcome,
        'fougere.error.code': span.error,
        'fougere.failure': span.failure,
      }),
      startTimeUnixNano: Otlp.nanoseconds(span.startedAt),
      endTimeUnixNano: ended,
      ...(span.thrown !== undefined && {
        events: [
          {
            name: 'exception',
            timeUnixNano: ended,
            attributes: Otlp.exception(span.thrown),
          },
        ],
      }),
      status:
        span.outcome === 'error'
          ? { code: SpanDocument.STATUS.error, message: SpanDocument.messageOf(span) }
          : { code: SpanDocument.STATUS.ok },
    };
  }

  private static messageOf({ thrown, error }: FinishedSpan): string | undefined {
    return thrown instanceof Error ? thrown.message : error;
  }

  private static kindOf({ kind, crossing }: FinishedSpan): number {
    if (kind === 'statement' || crossing === 'sent') return SpanDocument.KIND.client;

    return crossing === 'received'
      ? SpanDocument.KIND.server
      : SpanDocument.KIND.internal;
  }
}
