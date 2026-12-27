import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** It has to be paid for first. */
export class PaymentRequiredError extends PublicError {
  static override readonly errorName: string = 'PaymentRequiredError';
  static override readonly kind: ErrorKind = 'PAYMENT_REQUIRED';
}
