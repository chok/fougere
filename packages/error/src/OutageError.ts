import type { ErrorKind } from './ErrorCode.js';
import { PublicError } from './PublicError.js';

export class OutageError extends PublicError {
  static override readonly kind: ErrorKind = 'SERVICE_UNAVAILABLE';

  override isRefusal(): boolean {
    return false;
  }
}
