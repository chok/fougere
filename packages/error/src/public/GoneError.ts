import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** It existed, and will not come back. */
export class GoneError extends PublicError {
  static override readonly errorName: string = 'GoneError';
  static override readonly kind: ErrorKind = 'GONE';
}
