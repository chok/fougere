import type { Reason } from './Reason.js';

/** One thing that does not hold, and whether an app starts with it. */
export interface Diagnostic extends Reason {
  /** `blocking` means the app serves less than its source declares. */
  severity: 'blocking' | 'warning';
  filePath: string;
}
