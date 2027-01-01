import type { Collector } from '../export/Collector.js';
import { Exporter } from '../export/Exporter.js';
import type { Metrics } from '../metrics/Metrics.js';
import type { FinishedSpan, SpanSink } from '../trace/FinishedSpan.js';
import { MetricDocument } from './MetricDocument.js';
import type { Resource } from './Resource.js';
import { SpanDocument } from './SpanDocument.js';

/** Sends the spans a budget keeps, and the metrics, which count them all: a gauge that stops reads as gone, not idle. */
export class SpanExporter extends Exporter<FinishedSpan> {
  constructor(
    collector: Collector,
    resource: Resource,
    metrics: Pick<Metrics, 'snapshot'>,
  ) {
    super((spans) =>
      Promise.all([
        spans.length > 0 &&
          collector.send('traces', () => SpanDocument.fromSpans(resource, spans)),
        collector.send('metrics', () =>
          MetricDocument.fromSnapshot(resource, metrics.snapshot()),
        ),
      ]),
    );
  }

  readonly sink: SpanSink = (span) => {
    if (span.sampled) this.add(span);
  };
}
