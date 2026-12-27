import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class RequestTimeoutError extends PublicError {
  static override readonly kind: ErrorKind = 'REQUEST_TIMEOUT';
}
