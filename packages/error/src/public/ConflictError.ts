import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** It contradicts what is already there. */
export class ConflictError extends PublicError {
  static override readonly errorName: string = 'ConflictError';
  static override readonly kind: ErrorKind = 'CONFLICT';
}
