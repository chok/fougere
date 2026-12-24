import type { CallRecord } from './CallRecord.js';

/** One page of the ring. */
export interface CallPage {
  calls: CallRecord[];
  cursor: number;
  /** Changes when the app starts again, and every cursor with it. */
  run: string;
  inFlight: number;
  dropped: number;
}
