import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class PayloadTooLargeError extends PublicError {
  static override readonly kind: ErrorKind = 'PAYLOAD_TOO_LARGE';
}
