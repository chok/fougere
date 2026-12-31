import type { RouteKind } from './RouteKind.js';

/** Why a call ended otherwise than with an answer. */
export interface CallRefusal {
  code?: string;
  message: string;
  /** What its caller was told of a failure, and what the logs name it by. */
  trackingId?: string;
  /** The fields a validation refused. */
  fields?: { path: string; message: string }[];
  /** The line of the project a failure comes from, `fronds/shop/handlers/OrderHandler.ts:45`. */
  at?: string;
}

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
  /** The door its caller came through, `rest` for one; absent for a call the code made. */
  door?: string;
  /** Called by an event that was announced, and not by whoever asked. */
  isAnnounced?: boolean;
  /** How many statements it waited for itself. */
  statements?: number;
  startedAt: number;
  /** Known at `settled`. */
  ms?: number;
  /** `refused` is an answer its caller may read, `failed` a bug or an outage. */
  status: 'running' | 'ok' | 'refused' | 'failed';
  refusal?: CallRefusal;
}
