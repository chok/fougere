import { Endpoint } from '../export/Endpoint.js';
import { Exporter } from '../export/Exporter.js';
import type { FinishedSpan, SpanSink } from '../trace/FinishedSpan.js';
import { MetricDocument } from './MetricDocument.js';
import type { OtlpOptions } from './OtlpOptions.js';
import { SpanDocument } from './SpanDocument.js';

/** Sends the spans a budget keeps, and the metrics, which count them all. */
export class OtlpExporter extends Exporter<FinishedSpan> {
  constructor({ service, url = 'http://localhost:4318/v1/traces', metrics, metricsUrl = url.replace(/\/v1\/traces$/, '/v1/metrics'), flushMs, onError }: OtlpOptions) {
    const traces = new Endpoint(url, onError);
    const measures = new Endpoint(metricsUrl, onError);

    super((spans) => Promise.all([
      spans.length > 0 && traces.post(() => SpanDocument.of(service, spans)),
      metrics && measures.post(() => MetricDocument.of(service, metrics.snapshot())),
    ]), flushMs);
  }

  /** Hand to `onSpan`. */
  readonly sink: SpanSink = (span) => {
    if (span.sampled) this.add(span);
  };
}
