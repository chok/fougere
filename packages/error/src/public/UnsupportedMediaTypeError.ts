import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** What was sent is in a form nothing here reads. */
export class UnsupportedMediaTypeError extends PublicError {
  static override readonly errorName: string = 'UnsupportedMediaTypeError';
  static override readonly kind: ErrorKind = 'UNSUPPORTED_MEDIA_TYPE';
}
