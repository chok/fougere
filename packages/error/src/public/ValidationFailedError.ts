import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** What was sent does not hold; `details` names each field. */
export class ValidationFailedError extends PublicError {
  static override readonly errorName: string = 'ValidationFailedError';
  static override readonly kind: ErrorKind = 'VALIDATION_FAILED';
}
