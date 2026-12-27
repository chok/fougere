import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class UnauthorizedError extends PublicError {
  static override readonly kind: ErrorKind = 'UNAUTHORIZED';
}
