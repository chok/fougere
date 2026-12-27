import type { ErrorKind } from './ErrorCode.js';
import { FougereError, type ErrorDescriptor } from './FougereError.js';

/**
 * Ex: `class SoldOutError extends ConflictError { static override readonly code = 'SOLD_OUT'; }`.
 *
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class PublicError extends FougereError {
  static override readonly errorName: string = 'PublicError';

  static readonly kind: ErrorKind = 'BAD_REQUEST';

  static override get code(): string {
    return this.kind;
  }

  get kind(): ErrorKind {
    return (this.constructor as typeof PublicError).kind;
  }

  override toJSON(): ErrorDescriptor {
    const { code, ...said } = super.toJSON();

    return { code, ...(code !== this.kind && { kind: this.kind }), ...said };
  }
}
