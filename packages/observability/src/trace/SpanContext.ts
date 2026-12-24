/** A step in a trace, as both halves of a split agree on it. */
export interface SpanContext {
  /** The whole call, across every process. 32 hex. */
  traceId: string;
  /** This step. 16 hex. */
  spanId: string;
  /** Whether a collector is sent it. */
  sampled: boolean;
}
