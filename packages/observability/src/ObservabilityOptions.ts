import type { SpanSink } from './trace/FinishedSpan.js';
import type { TracingOptions } from './trace/TracingOptions.js';

export interface ObservabilityOptions extends Pick<TracingOptions, 'spanPerStatement' | 'sample'> {
  /** What a dashboard groups this process by, and the name a log line carries. */
  service?: string;
  /** An OTLP collector's base URL — SigNoz, Jaeger, Tempo all read the same one. */
  otlp?: string;
  flushMs?: number;
  /** A collector that cannot be reached is the app's business, not its failure. */
  onError?: (error: unknown) => void;
  /** One more taker for this app's spans, released with the app. */
  onSpan?: SpanSink;
  /** Bucket bounds in seconds for the duration histograms. */
  bounds?: readonly number[];
}
