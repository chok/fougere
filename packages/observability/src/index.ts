/** @fougere/observability — one span per operation, and the trace that survives a wire. */
export { observability } from './observability.js';
export type { ObservabilityOptions } from './ObservabilityOptions.js';
export { activeCalls, flushTelemetry } from './telemetry.js';
export type { Crossing, FinishedSpan, SpanKind, SpanSink } from './trace/FinishedSpan.js';
export type { SpanContext } from './trace/SpanContext.js';
