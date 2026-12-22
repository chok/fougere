import type { ErrorCode, Family } from './ErrorCode.js';
import { FougereError, type ErrorDescriptor } from './FougereError.js';

/**
 * An error its caller may read whole: a refusal, never an accident. Extend it, or one of its families.
 * Ex: `class SoldOutError extends ConflictError { override readonly code = 'SOLD_OUT'; }`.
 *
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class PublicError extends FougereError {
  static override readonly errorName: string = 'PublicError';

  override readonly code: ErrorCode = 'BAD_REQUEST';

  /** What it is to a reader who knows nothing of its code: REST takes its status from there. */
  readonly family: Family = 'BAD_REQUEST';

  override toJSON(): ErrorDescriptor {
    const { code, ...said } = super.toJSON();

    return { code, ...(code !== this.family && { family: this.family }), ...said };
  }
}

/** Something this app relies on does not answer: the caller may read it, and somebody has to be told. */
export class OutageError extends PublicError {
  static override readonly errorName: string = 'OutageError';

  override readonly code: ErrorCode = 'SERVICE_UNAVAILABLE';

  override readonly family: Family = 'SERVICE_UNAVAILABLE';
}
