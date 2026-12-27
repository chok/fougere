import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class LockedError extends PublicError {
  static override readonly kind: ErrorKind = 'LOCKED';
}
