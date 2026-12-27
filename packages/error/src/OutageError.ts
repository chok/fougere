import type { ErrorKind } from './ErrorCode.js';
import { PublicError } from './PublicError.js';

export class OutageError extends PublicError {
  static override readonly errorName: string = 'OutageError';

  static override readonly kind: ErrorKind = 'SERVICE_UNAVAILABLE';
}
