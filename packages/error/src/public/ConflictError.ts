import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class ConflictError extends PublicError {
  static override readonly kind: ErrorKind = 'CONFLICT';
}
