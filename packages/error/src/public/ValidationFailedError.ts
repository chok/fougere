import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class ValidationFailedError extends PublicError {
  static override readonly kind: ErrorKind = 'VALIDATION_FAILED';
}
