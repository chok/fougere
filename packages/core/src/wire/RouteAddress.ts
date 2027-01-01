import type { RouteAddressInput } from './RouteAddressInput.js';

/** Canonical identity of one callable operation. */
export class RouteAddress {
  readonly address: string;
  readonly operation: string;
  readonly surface?: string;

  constructor({ address, operation, surface }: RouteAddressInput) {
    this.address = RouteAddress.filled(address, 'address');
    this.operation = RouteAddress.filled(operation, 'operation');
    this.surface =
      surface === undefined ? undefined : RouteAddress.filled(surface, 'surface');
    Object.freeze(this);
  }

  /** Reads back what `toString` writes for an address with no surface — `post.list`. */
  static parse(written: string): RouteAddress | undefined {
    const dot = written.indexOf('.');
    if (dot <= 0 || dot === written.length - 1) return undefined;

    return new RouteAddress({
      address: written.slice(0, dot),
      operation: written.slice(dot + 1),
    });
  }

  key(): string {
    return JSON.stringify([this.surface ?? null, this.address, this.operation]);
  }

  equals(other: RouteAddress): boolean {
    return this.key() === other.key();
  }

  toString(): string {
    const audience = this.surface ? `${this.surface}/` : '';

    return `${audience}${this.address}.${this.operation}`;
  }

  toJSON(): RouteAddressInput {
    return {
      address: this.address,
      operation: this.operation,
      ...(this.surface !== undefined ? { surface: this.surface } : {}),
    };
  }

  private static filled(value: string, name: string): string {
    if (value.trim().length === 0) throw new TypeError(`Route ${name} cannot be empty`);

    return value;
  }
}
