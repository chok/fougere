import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** More was sent than is read. */
export class PayloadTooLargeError extends PublicError {
  static override readonly errorName: string = 'PayloadTooLargeError';
  static override readonly kind: ErrorKind = 'PAYLOAD_TOO_LARGE';
}
