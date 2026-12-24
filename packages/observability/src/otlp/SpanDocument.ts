import type { FinishedSpan } from '../trace/FinishedSpan.js';
import { Otlp } from './Otlp.js';

/** Spans as OTLP writes them. */
export class SpanDocument {
  private static readonly KIND = { internal: 1, server: 2, client: 3 };

  private static readonly STATUS = { ok: 1, error: 2 };

  static of(service: string, spans: readonly FinishedSpan[]): object {
    return Otlp.document('Spans', service, { spans: spans.map(SpanDocument.span) });
  }

  private static span(this: void, span: FinishedSpan): object {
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
        'fougere.frond': span.frond,
        'fougere.caller_frond': span.callerFrond,
        'fougere.statements': span.kind === 'operation' ? span.statements : undefined,
        'fougere.outcome': span.outcome,
        'fougere.error': span.error,
        'fougere.failure': span.failure,
      }),
      startTimeUnixNano: Otlp.nanoseconds(span.startedAt),
      endTimeUnixNano: Otlp.nanoseconds(span.startedAt + span.ms),
      status: span.outcome === 'error' ? { code: SpanDocument.STATUS.error, message: span.error } : { code: SpanDocument.STATUS.ok },
    };
  }

  private static kindOf({ kind, crossing }: FinishedSpan): number {
    if (kind === 'statement' || crossing === 'sent') return SpanDocument.KIND.client;

    return crossing === 'received' ? SpanDocument.KIND.server : SpanDocument.KIND.internal;
  }
}
