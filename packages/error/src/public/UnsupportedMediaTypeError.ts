import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class UnsupportedMediaTypeError extends PublicError {
  static override readonly kind: ErrorKind = 'UNSUPPORTED_MEDIA_TYPE';
}
