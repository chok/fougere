import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** Someone else holds it for now. */
export class LockedError extends PublicError {
  static override readonly errorName: string = 'LockedError';
  static override readonly kind: ErrorKind = 'LOCKED';
}
