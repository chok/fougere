import type { ErrorCode } from './ErrorCode.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';

/** The names an error answers to, its own first — read where two copies of this package were installed. */
const NAMES = Symbol.for('fougere.error.names');

/**
 * What Fougere, a package or an app knew was wrong, and says; any other error is an accident.
 * Extended directly it speaks to the developer: a caller reads `Internal error`.
 *
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors).
 */
export class FougereError<Code extends string = string> extends Error {
  /** Written, since a bundler renames the class. */
  static readonly errorName: string = 'FougereError';

  static readonly code: string = 'INTERNAL_ERROR';

  address?: string;

  operation?: string;

  readonly details?: unknown;

  /** What the logs name this failure by, on an error another process answered. */
  readonly id?: string;

  constructor(message: string, { cause, details, address, operation, id }: FougereErrorOptions = {}) {
    super(message, cause === undefined ? undefined : { cause });
    Object.defineProperty(this, 'name', { value: this[NAMES][0], configurable: true, writable: true });
    this.address = address;
    this.operation = operation;
    this.details = details;
    this.id = id;
  }

  static override [Symbol.hasInstance](value: unknown): boolean {
    if (Function.prototype[Symbol.hasInstance].call(this, value)) return true;
    const { ownName } = this;
    if (ownName === undefined || typeof value !== 'object' || value === null) return false;

    return (value as { [NAMES]?: readonly string[] })[NAMES]?.includes(ownName) === true;
  }

  /** The name this class states itself, none when it only inherits one. */
  protected static get ownName(): string | undefined {
    return Object.hasOwn(this, 'errorName') ? this.errorName : undefined;
  }

  get code(): Code {
    return (this.constructor as typeof FougereError).code as Code;
  }

  get [NAMES](): readonly string[] {
    const names: string[] = [];
    for (let level = this.constructor; level !== Error && typeof level === 'function'; level = Object.getPrototypeOf(level)) {
      const { ownName } = level as typeof FougereError;
      if (ownName !== undefined) names.push(ownName);
    }

    return names;
  }

  /** Where the call was refused; the innermost facade wins. */
  at(address: string, operation: string): this {
    this.address ??= address;
    this.operation ??= operation;

    return this;
  }

  toJSON(): ErrorDescriptor {
    return {
      code: this.code,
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
