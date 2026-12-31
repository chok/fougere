import type { ErrorKind } from './ErrorCode.js';
import { FougereError } from './FougereError.js';

/**
 * Ex: `class SoldOutError extends ConflictError { static override readonly code = 'SOLD_OUT'; }`.
 *
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class PublicError extends FougereError {
  static override readonly kind: ErrorKind = 'BAD_REQUEST';

  override get kind(): ErrorKind {
    return (this.constructor as typeof PublicError).kind;
  }

  override isRefusal(): boolean {
    return true;
  }
}
