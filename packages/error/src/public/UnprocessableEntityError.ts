import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class UnprocessableEntityError extends PublicError {
  static override readonly kind: ErrorKind = 'UNPROCESSABLE_ENTITY';
}
