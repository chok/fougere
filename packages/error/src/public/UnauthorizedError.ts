import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** Nobody is signed in. */
export class UnauthorizedError extends PublicError {
  static override readonly kind: ErrorKind = 'UNAUTHORIZED';
}
