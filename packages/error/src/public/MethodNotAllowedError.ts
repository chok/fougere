import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** The address exists, and not this way. */
export class MethodNotAllowedError extends PublicError {
  static override readonly kind: ErrorKind = 'METHOD_NOT_ALLOWED';
}
