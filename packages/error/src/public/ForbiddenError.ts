import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** Someone is signed in, and may not do this. */
export class ForbiddenError extends PublicError {
  static override readonly errorName: string = 'ForbiddenError';
  static override readonly kind: ErrorKind = 'FORBIDDEN';
}
