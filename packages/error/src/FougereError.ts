import type { ErrorCode, ErrorKind } from './ErrorCode.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';

/**
 * What Fougere, a package or an app knew was wrong, and says; any other error is an accident.
 * Extended directly it speaks to the developer: a caller reads `Internal error`.
 *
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

  /** What the logs name this failure by, on an error another process answered. */
  readonly id?: string;

  constructor(message: string, { cause, details, address, operation, id }: FougereErrorOptions = {}) {
    super(message, cause === undefined ? undefined : { cause });
    Object.defineProperty(this, 'name', { value: new.target.name, configurable: true, writable: true });
    this.address = address;
    this.operation = operation;
    this.details = details;
    this.id = id;
  }

  /** Any thrown value as a `FougereError`: itself when it is one, a bug holding it as its cause otherwise. */
  static from(thrown: unknown): FougereError {
    if (thrown instanceof FougereError) return thrown;

    return new FougereError(String((thrown as { message?: unknown } | undefined)?.message ?? thrown), { cause: thrown });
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

  /** Where the call was refused; the innermost facade wins. */
  at(address: string, operation: string): this {
    this.address ??= address;
    this.operation ??= operation;

    return this;
  }

  /** The same error under another class, whose constructor is not run: what it was given stayed in the process that threw. */
  as(errorClass: abstract new (...args: never[]) => FougereError): FougereError {
    const { message, cause, details, address, operation, id } = this;

    return Reflect.construct(FougereError, [message, { cause, details, address, operation, id }], errorClass) as FougereError;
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

/** An error as it crosses a process or reaches a page, where its class does not. */
export interface ErrorDescriptor {
  code: ErrorCode;
  /** What a reader who never heard of the code treats it as; absent when the code says it. */
  kind?: ErrorCode;
  message: string;
  address?: string;
  operation?: string;
  details?: unknown;
  /** What the logs name it by, when it is a failure and not a refusal. */
  id?: string;
}
