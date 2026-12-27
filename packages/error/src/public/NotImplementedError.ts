import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** It is declared, and nothing does it yet. */
export class NotImplementedError extends PublicError {
  static override readonly errorName: string = 'NotImplementedError';
  static override readonly kind: ErrorKind = 'NOT_IMPLEMENTED';
}
