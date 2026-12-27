import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class TooManyRequestsError extends PublicError {
  static override readonly kind: ErrorKind = 'TOO_MANY_REQUESTS';
}
