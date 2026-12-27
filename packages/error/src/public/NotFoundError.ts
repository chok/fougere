import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** Nothing answers that name. */
export class NotFoundError extends PublicError {
  static override readonly errorName: string = 'NotFoundError';
  static override readonly kind: ErrorKind = 'NOT_FOUND';
}
