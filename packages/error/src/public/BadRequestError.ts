import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class BadRequestError extends PublicError {
  static override readonly kind: ErrorKind = 'BAD_REQUEST';
}
