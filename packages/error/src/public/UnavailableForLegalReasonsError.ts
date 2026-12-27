import type { ErrorKind } from '../ErrorCode.js';
import { PublicError } from '../PublicError.js';

/** The law forbids showing it. */
export class UnavailableForLegalReasonsError extends PublicError {
  static override readonly errorName: string = 'UnavailableForLegalReasonsError';
  static override readonly kind: ErrorKind = 'UNAVAILABLE_FOR_LEGAL_REASONS';
}
