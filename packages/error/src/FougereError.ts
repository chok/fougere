import type { ErrorCode, ErrorKind } from './ErrorCode.js';
import type { ErrorDescriptor } from './ErrorDescriptor.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';

/**
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class FougereError extends Error {
  static readonly kind: ErrorKind = 'INTERNAL_ERROR';

  static get code(): string {
    return this.kind;
  }

  address?: string;

  operation?: string;

  readonly details?: unknown;

  readonly id: string;

  constructor(
    message: string,
    { cause, details, address, operation, id }: FougereErrorOptions = {},
  ) {
    super(message, cause === undefined ? undefined : { cause });

    this.address = address;
    this.operation = operation;
    this.details = details;

    this.id = id ?? this.forwardedId() ?? this.newId();
  }

  protected forwardedId(): string | undefined {
    return this.cause instanceof FougereError ? this.cause.id : undefined;
  }

  protected newId(): string {
    return Math.random().toString(16).slice(2, 10);
  }

  static from(thrown: unknown): FougereError {
    if (thrown instanceof FougereError) return thrown;

    if (!(thrown instanceof Error))
      return new FougereError(String(thrown), { cause: thrown });

    const error = new FougereError(thrown.message, { cause: thrown });

    Object.defineProperty(error, 'name', { value: thrown.name });

    error.stack = thrown.stack;

    return error;
  }

  override get name(): string {
    return this.constructor.name;
  }

  get code(): ErrorCode {
    return (this.constructor as typeof FougereError).code;
  }

  get kind(): ErrorKind {
    return (this.constructor as typeof FougereError).kind;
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
      id: this.id,
    };
  }
}
