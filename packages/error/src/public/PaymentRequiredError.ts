import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class PaymentRequiredError extends PublicError {
  static override readonly kind: ErrorKind = 'PAYMENT_REQUIRED';
}
