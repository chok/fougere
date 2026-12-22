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

  readonly code: Code = 'INTERNAL_ERROR' as string as Code;

  address?: string;

  operation?: string;

  readonly details?: unknown;

  constructor(message: string, { cause, details, address, operation }: FougereErrorOptions = {}) {
    super(message, cause === undefined ? undefined : { cause });
    const { errorName } = new.target;
    Object.defineProperty(this, 'name', { value: errorName, configurable: true, writable: true });
    this.address = address;
    this.operation = operation;
    this.details = details;
  }

  static override [Symbol.hasInstance](value: unknown): boolean {
    if (Function.prototype[Symbol.hasInstance].call(this, value)) return true;
    if (!Object.hasOwn(this, 'errorName') || typeof value !== 'object' || value === null) return false;

    return (value as { [NAMES]?: readonly string[] })[NAMES]?.includes(this.errorName) === true;
  }

  get [NAMES](): readonly string[] {
    const names: string[] = [];
    for (let level = this.constructor; level !== Error && typeof level === 'function'; level = Object.getPrototypeOf(level)) {
      if (Object.hasOwn(level, 'errorName')) names.push((level as typeof FougereError).errorName);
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
    };
  }
}

/** An error as it crosses a process or reaches a page, where its class does not. */
export interface ErrorDescriptor {
  code: string;
  /** What a reader who never heard of the code treats it as; absent when the code says it. */
  family?: string;
  message: string;
  address?: string;
  operation?: string;
  details?: unknown;
}
