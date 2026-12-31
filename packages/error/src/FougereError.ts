import type { ErrorCode, ErrorKind } from './ErrorCode.js';
import type { ErrorDescriptor } from './ErrorDescriptor.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';

/**
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class FougereError extends Error {
  static readonly kind: ErrorKind = 'INTERNAL_ERROR';

  private static readonly trackingIds = new WeakMap<Error, string>();

  static get code(): string {
    return this.kind;
  }

  address?: string;

  operation?: string;

  readonly details?: unknown;

  readonly trackingId: string;

  constructor(
    message: string,
    { cause, details, address, operation, trackingId }: FougereErrorOptions = {},
  ) {
    super(message, cause === undefined ? undefined : { cause });

    this.address = address;
    this.operation = operation;
    this.details = details;

    this.trackingId = trackingId ?? this.forwardedTrackingId() ?? this.newTrackingId();
    if (cause instanceof Error) FougereError.trackingIds.set(cause, this.trackingId);
  }

  protected forwardedTrackingId(): string | undefined {
    if (this.cause instanceof FougereError) return this.cause.trackingId;

    return this.cause instanceof Error ? FougereError.trackingIds.get(this.cause) : undefined;
  }

  protected newTrackingId(): string {
    return Math.random().toString(16).slice(2, 10).padEnd(8, '0');
  }

  static from(thrown: unknown): FougereError {
    if (thrown instanceof FougereError) return thrown;

    if (!(thrown instanceof Error))
      return new FougereError(FougereError.textOf(thrown), { cause: thrown });

    const error = new FougereError(thrown.message, { cause: thrown });

    Object.defineProperty(error, 'name', { value: thrown.name });

    error.stack = thrown.stack;

    return error;
  }

  private static textOf(thrown: unknown): string {
    try {
      return String(thrown);
    } catch {
      return Object.prototype.toString.call(thrown);
    }
  }

  override get name(): string {
    return this.constructor.name;
  }

  get code(): ErrorCode {
    return (this.constructor as typeof FougereError).code;
  }

  get kind(): ErrorKind {
    return 'INTERNAL_ERROR';
  }

  isRefusal(): boolean {
    return false;
  }

  at(address: string, operation: string): this {
    this.address ??= address;
    this.operation ??= operation;

    return this;
  }

  toJSON(): ErrorDescriptor {
    return {
      code: this.code,
      ...(this.code !== this.kind && { kind: this.kind }),
      message: this.message,
      ...(this.address && { address: this.address }),
      ...(this.operation && { operation: this.operation }),
      ...(this.details !== undefined && { details: this.details }),
      trackingId: this.trackingId,
    };
  }
}
