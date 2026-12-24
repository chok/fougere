import type { RouteKind } from './RouteKind.js';

/** What crosses the facade. */
export interface CallRecord {
  /** Moves each time the call does, so a reader asking for what is above its own cursor hears how it ended. */
  seq: number;
  /** Which call it is, for as long as the process runs. */
  id: number;
  /** The call it was made inside. */
  parent?: number;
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
  /** `refused` is an answer its caller may read, `failed` a bug or an outage. */
  status: 'running' | 'ok' | 'refused' | 'failed';
  refusal?: { code?: string; message: string; id?: string };
}
