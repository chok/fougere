import type { ErrorCode, ErrorKind } from './ErrorCode.js';
import type { ErrorDescriptor } from './ErrorDescriptor.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';

/**
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class FougereError extends Error {
  static readonly kind: ErrorKind = 'INTERNAL_ERROR';

  /** The id of an error already read: the log and the caller name the same one. */
  private static readonly ids = new WeakMap<object, string>();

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
    for (const known of this.causes()) if (!FougereError.ids.has(known)) FougereError.ids.set(known, this.id);
  }

  protected forwardedId(): string | undefined {
    for (const cause of this.causes()) {
      const id = cause instanceof FougereError ? cause.id : FougereError.ids.get(cause);
      if (id !== undefined) return id;
    }

    return undefined;
  }

  protected newId(): string {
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

  /** What it was thrown for, then what that was thrown for, each once. */
  private causes(): ReadonlySet<object> {
    const causes = new Set<object>();
    for (let cause = this.cause; typeof cause === 'object' && cause !== null && !causes.has(cause); cause = cause instanceof Error ? cause.cause : undefined) causes.add(cause);

    return causes;
  }

  private static textOf(thrown: unknown): string {
    try {
      return String(thrown);
    } catch {
      return 'Something was thrown that is no error, and nothing can be read of it.';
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
      id: this.id,
    };
  }
}
