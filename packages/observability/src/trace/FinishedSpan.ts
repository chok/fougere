import type { Outcome } from '@fougere/core';
import type { SpanContext } from './SpanContext.js';

/** What a span is a span of: an operation, or a statement under one. */
export type SpanKind = 'operation' | 'statement';

/** Which end of a hop an operation span stands at — absent when the call stayed in this process. */
export type Crossing = 'sent' | 'received';

/** A step that has finished, and what it did. */
export interface FinishedSpan extends SpanContext {
  parentId: string | undefined;
  /**
   * The frond of the enclosing step, when it is a different one.
   * Ex: `shop → catalog`.
   */
  callerFrond: string | undefined;
  /** Which frond owned the op — the deployment unit, so the first thing a reader groups by. */
  frond: string | undefined;
  kind: SpanKind;
  crossing: Crossing | undefined;
  address: string;
  operation: string;
  /** When it started, in epoch milliseconds — an INSTANT, not an offset. */
  startedAt: number;
  ms: number;
  /** `ms` minus the time it waited for the operations and the statements it started. */
  selfMs: number;
  /** How many statements ran under this step — one per row is the shape of an N+1. */
  statements: number;
  outcome: Outcome;
  /** The code it was refused or failed under, absent when it answered. */
  error: string | undefined;
  /** What the logs name its failure by, in every process it went through. */
  failure: string | undefined;
  /** What was thrown, when it is a failure: a refusal is an answer. */
  thrown?: unknown;
}

export type SpanSink = (span: FinishedSpan) => void;
