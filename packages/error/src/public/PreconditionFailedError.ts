import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class PreconditionFailedError extends PublicError {
  static override readonly kind: ErrorKind = 'PRECONDITION_FAILED';
}
