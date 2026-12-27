import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class ForbiddenError extends PublicError {
  static override readonly kind: ErrorKind = 'FORBIDDEN';
}
