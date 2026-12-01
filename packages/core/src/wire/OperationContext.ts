import type { OperationKind } from './OperationKind.js';

export interface OperationContext {
  /** The address the operation answers at — `checkout` in `checkout.pay`. */
  address: string;
  /** The frond that owns this operation, absent only where none claims the call. */
  frond?: string;
  /** The class that answers, as the scan named it — `PostHandler`. */
  handler?: string;
  /** Operation name (e.g. 'create', 'findById', 'searchByTitle'). */
  operation: string;
  /** What the operation's card says it is — a query, safe to run again, or a command. */
  kind: OperationKind;
  /** Arguments passed to the operation. */
  args: unknown[];
  /** Extensible bag — middlewares deposit data here (user, permissions, etc.). */
  state: Record<string, unknown>;
  /** Transport-agnostic invocation context (params, query, input, state). */
  invocation?: import('./InvocationContext.js').InvocationContext;
  /** Set by the facade that hands the call to a transport — the dual of `invocation.fromAnotherProcess`. */
  toAnotherProcess?: true;
}
