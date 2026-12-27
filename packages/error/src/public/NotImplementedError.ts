import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class NotImplementedError extends PublicError {
  static override readonly kind: ErrorKind = 'NOT_IMPLEMENTED';
}
