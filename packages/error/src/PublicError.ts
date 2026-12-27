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

  /** `ConflictError` for `CONFLICT`. */
  protected static override get ownName(): string | undefined {
    return super.ownName ?? (Object.hasOwn(this, 'kind') ? PublicError.nameOf(this.kind) : undefined);
  }

  private static nameOf(kind: ErrorKind): string {
    return `${kind.split('_').map((word) => word[0] + word.slice(1).toLowerCase()).join('')}Error`;
  }

  get kind(): ErrorKind {
    return (this.constructor as typeof PublicError).kind;
  }

  override toJSON(): ErrorDescriptor {
    const { code, ...said } = super.toJSON();

    return { code, ...(code !== this.kind && { kind: this.kind }), ...said };
  }
}
