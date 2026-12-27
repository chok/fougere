import type { ErrorKind } from './ErrorCode.js';
import type { ErrorDescriptor } from './ErrorDescriptor.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';

/**
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class FougereError<Code extends string = string> extends Error {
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

    this.id = id ?? this.forwardedId() ?? FougereError.newId();
  }

  private forwardedId(): string | undefined {
    return this.cause instanceof FougereError ? this.cause.id : undefined;
  }

  private static newId(): string {
    return [...globalThis.crypto.getRandomValues(new Uint8Array(4))]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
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

  get origin(): unknown {
    const cause = this.cause as { message?: unknown } | undefined;

    return cause?.message === this.message ? cause : this;
  }

  get originCode(): string {
    const { code, name } = this.origin as { code?: unknown; name?: unknown };

    return typeof code === 'string' ? code : String(name);
  }

  override get name(): string {
    return this.constructor.name;
  }

  get code(): Code {
    return (this.constructor as typeof FougereError).code as Code;
  }

  get kind(): ErrorKind {
    return (this.constructor as typeof FougereError).kind;
  }

  isRefusal(): boolean {
    return false;
  }

  writeTo(log: { error(text: string, ...args: unknown[]): void }, line: string): void {
    log.error(`${line} #${this.id}`, this.origin);
  }

  at(address: string, operation: string): this {
    this.address ??= address;
    this.operation ??= operation;

    return this;
  }

  toJSON(): ErrorDescriptor {
    return {
      code: this.code,
      ...((this.code as string) !== this.kind && { kind: this.kind }),
      message: this.message,
      ...(this.address && { address: this.address }),
      ...(this.operation && { operation: this.operation }),
      ...(this.details !== undefined && { details: this.details }),
      id: this.id,
    };
  }
}
