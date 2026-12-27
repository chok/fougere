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

  readonly id?: string;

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

  /** What this one was thrown for keeps its id, so a failure has the same from where it broke to its caller. */
  private forwardedId(): string | undefined {
    return this.cause instanceof FougereError ? this.cause.id : undefined;
  }

  /** None for a refusal: nothing broke, so there is nothing to look up. */
  private newId(): string | undefined {
    if (this.isRefusal()) return undefined;

    return [...globalThis.crypto.getRandomValues(new Uint8Array(4))]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  /** Any thrown value as a `FougereError`: itself when it is one, a bug holding it otherwise, under its name and its stack. */
  static from(thrown: unknown): FougereError {
    if (thrown instanceof FougereError) return thrown;

    if (!(thrown instanceof Error)) return new FougereError(String(thrown), { cause: thrown });

    const error = new FougereError(thrown.message, { cause: thrown });
    Object.defineProperty(error, 'name', { value: thrown.name });
    error.stack = thrown.stack;

    return error;
  }

  /** What was thrown first, when this only holds it. */
  get origin(): unknown {
    const cause = this.cause as { message?: unknown } | undefined;

    return cause?.message === this.message ? cause : this;
  }

  /** Its code, or the one of what it holds, or its class: `SOLD_OUT`, `ENOENT`, `TypeError`. */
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

  /** Whether the app said no, as it should; anything else is a failure somebody has to look at. */
  isRefusal(): boolean {
    return false;
  }

  /** Writes it whole, with its stack, for whoever stops it; who lets it through names it by its id. */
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
      ...(this.id !== undefined && { id: this.id }),
    };
  }
}
