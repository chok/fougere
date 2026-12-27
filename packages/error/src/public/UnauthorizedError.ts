import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** Nobody is signed in. */
export class UnauthorizedError extends PublicError {
  static override readonly errorName: string = 'UnauthorizedError';
  static override readonly kind: ErrorKind = 'UNAUTHORIZED';
}
