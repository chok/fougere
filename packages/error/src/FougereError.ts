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

  /** What the logs and the caller name a failure by; a refusal has none. */
  readonly id?: string;

  readonly #isFromAnotherProcess: boolean;

  #isWritten: boolean;

  constructor(
    message: string,
    { cause, details, address, operation, id }: FougereErrorOptions = {},
  ) {
    super(message, cause === undefined ? undefined : { cause });
    Object.defineProperty(this, 'name', {
      value: new.target.name,
      configurable: true,
      writable: true,
    });
    this.address = address;
    this.operation = operation;
    this.details = details;
    const held = cause instanceof FougereError ? cause : undefined;
    this.#isFromAnotherProcess = id !== undefined || (held !== undefined && held.#isFromAnotherProcess);
    this.#isWritten = held !== undefined && held.#isWritten;
    this.id = id ?? (this.isRefusal() ? undefined : held?.id ?? FougereError.newId());
  }

  private static newId(): string {
    return [...globalThis.crypto.getRandomValues(new Uint8Array(4))]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  /** Any thrown value as a `FougereError`: itself when it is one, a bug holding it otherwise, under its name and its stack. */
  static from(thrown: unknown): FougereError {
    if (thrown instanceof FougereError) return thrown;

    const error = new FougereError(
      String((thrown as { message?: unknown } | undefined)?.message ?? thrown),
      { cause: thrown },
    );
    if (thrown instanceof Error) {
      Object.defineProperty(error, 'name', { value: thrown.name });
      error.stack = thrown.stack;
    }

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

  /** Whether this process wrote a line of it. */
  get isWritten(): boolean {
    return this.#isWritten;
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

  /** Writes it with its stack once, where it broke; by its id and its message after. */
  writeTo(log: { error(text: string, ...args: unknown[]): void }, line: string): void {
    if (this.#isWritten || this.#isFromAnotherProcess) log.error(`${line} #${this.id} ${this.message}`);
    else log.error(`${line} #${this.id}`, this.origin);
    this.#isWritten = true;
  }

  /** Where the call was refused; the innermost facade wins. */
  at(address: string, operation: string): this {
    this.address ??= address;
    this.operation ??= operation;

    return this;
  }

  /** The same error under another class, whose constructor is not run: what it was given stayed in the process that threw. */
  as(errorClass: abstract new (...args: never[]) => FougereError): FougereError {
    const { message, cause, details, address, operation, id } = this;

    return Reflect.construct(
      FougereError,
      [message, { cause, details, address, operation, id }],
      errorClass,
    ) as FougereError;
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
