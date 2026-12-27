import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

export class GoneError extends PublicError {
  static override readonly kind: ErrorKind = 'GONE';
}
