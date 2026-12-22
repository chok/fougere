import type { RouteKind } from './RouteKind.js';

/** What crosses the facade. */
export interface CallRecord {
  /** Monotonic, and the whole cursor protocol: a reader asks for what is above its own. */
  seq: number;
  frond?: string;
  address: string;
  operation: string;
  surface?: string;
  /** Known at `resolved`, so absent on a call that never found a route. */
  route?: RouteKind;
  /** The traceparent the invocation carried, when one did. */
  trace?: string;
  /** The peer that established this call, when one did. */
  caller?: string;
  startedAt: number;
  /** Known at `settled`. */
  ms?: number;
  status: 'running' | 'ok' | 'failed';
  refusal?: { code?: string; message: string; id?: string };
}
