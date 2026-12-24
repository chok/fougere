import type { SignedCall } from '@fougere/core/contract';

/** What a sender may say of its calls. */
export interface HttpTransportOptions {
  /** Abort a call after this long. A timed-out call may have executed — it is never retried. */
  timeoutMs?: number;
  /** Extra attempts when the request never left, or when a connection closed on the reading of a card, which may be asked twice. */
  retries?: number;
  /** Signs the state this transport sends, so the receiver can check it. */
  sign?: (call: SignedCall) => Promise<string>;
  /** Who performs the request. */
  fetch?: (input: string, init: RequestInit) => Promise<Response>;
}
