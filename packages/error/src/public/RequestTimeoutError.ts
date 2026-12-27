import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** The caller took too long to send. */
export class RequestTimeoutError extends PublicError {
  static override readonly errorName: string = 'RequestTimeoutError';
  static override readonly kind: ErrorKind = 'REQUEST_TIMEOUT';
}
