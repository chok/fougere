import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** It is well formed, and makes no sense here. */
export class UnprocessableEntityError extends PublicError {
  static override readonly errorName: string = 'UnprocessableEntityError';
  static override readonly kind: ErrorKind = 'UNPROCESSABLE_ENTITY';
}
