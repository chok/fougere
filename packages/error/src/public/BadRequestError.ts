import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** The request itself cannot be read. */
export class BadRequestError extends PublicError {
  static override readonly errorName: string = 'BadRequestError';
  static override readonly kind: ErrorKind = 'BAD_REQUEST';
}
