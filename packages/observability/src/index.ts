/** @fougere/observability — one span per operation, and the trace that survives a wire. */
export type { Edge, FrondPlacement, Outcome, TopologyReport } from '@fougere/core';
export { observability } from './observability.js';
export type { ObservabilityOptions } from './ObservabilityOptions.js';
export { activeCalls, currentSpan, flushTelemetry, logs, metrics, otlp, registerFlush, tracing } from './parts.js';
export { statementsUnder } from './trace/statementsUnder.js';
export type { Crossing, FinishedSpan, SpanKind, SpanSink } from './trace/FinishedSpan.js';
export type { SpanContext } from './trace/SpanContext.js';
export type { Statement, Tracer } from './trace/Tracer.js';
export type { TracingOptions } from './trace/TracingOptions.js';
export type { Metrics } from './metrics/Metrics.js';
export type { OtlpExporter } from './otlp/OtlpExporter.js';
export type { LogExporter } from './logs/LogExporter.js';
