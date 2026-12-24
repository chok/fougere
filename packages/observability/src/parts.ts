import type { App } from '@fougere/core';
import { Flushes } from './export/Flushes.js';
import { LogExporter } from './logs/LogExporter.js';
import type { LogsOptions } from './logs/LogsOptions.js';
import { Metrics } from './metrics/Metrics.js';
import { OtlpExporter } from './otlp/OtlpExporter.js';
import type { OtlpOptions } from './otlp/OtlpOptions.js';
import type { SpanSink } from './trace/FinishedSpan.js';
import type { SpanContext } from './trace/SpanContext.js';
import { Step } from './trace/Step.js';
import { Tracer } from './trace/Tracer.js';
import type { TracingOptions } from './trace/TracingOptions.js';

/**
 * The tracer of one app, handed who takes the spans it finishes.
 *
 * Documented: [observability](https://fougere.dev/docs/run/observe).
 */
export function tracing(takers: readonly SpanSink[], options?: TracingOptions): Tracer {
  return new Tracer(takers, options);
}

/** What the operations of an app measured, `bounds` being the buckets in seconds. */
export function metrics(app?: App, bounds?: readonly number[]): Metrics {
  return new Metrics(app, bounds);
}

/** Sends spans, and metrics when it is handed some, to a collector. */
export function otlp(options: OtlpOptions): OtlpExporter {
  return new OtlpExporter(options);
}

/** Sends log lines to a collector, each with the trace it was written in. */
export function logs(options: LogsOptions): LogExporter {
  return new LogExporter(options);
}

/** The step running right now, if any. */
export function currentSpan(): SpanContext | undefined {
  return Step.current;
}

/** How many operations are running in this process. */
export function activeCalls(): number {
  return Step.active;
}

/** Send what is buffered, now. */
export function flushTelemetry(): Promise<void> {
  return Flushes.run();
}

/** Declare an exporter's flush, and answer the way to withdraw it. */
export function registerFlush(send: () => Promise<void>): () => void {
  return Flushes.add(send);
}
