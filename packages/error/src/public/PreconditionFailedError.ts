import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** What the caller relied on has changed. */
export class PreconditionFailedError extends PublicError {
  static override readonly errorName: string = 'PreconditionFailedError';
  static override readonly kind: ErrorKind = 'PRECONDITION_FAILED';
}
