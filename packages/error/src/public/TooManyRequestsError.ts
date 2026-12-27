import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** The caller asks too often. */
export class TooManyRequestsError extends PublicError {
  static override readonly errorName: string = 'TooManyRequestsError';
  static override readonly kind: ErrorKind = 'TOO_MANY_REQUESTS';
}
