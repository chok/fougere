import { ErrorCode, FougereError, type App } from '@fougere/core';

type Operations = NonNullable<ReturnType<App['operationsFor']>>;

/** What an address serves in this app, read off its operations rather than supposed. */
export class Served {
  private constructor(private readonly operations: Operations) {}

  /** The operations an address answers, on a surface or none. */
  static at(app: App, address: string, surface?: string): Served {
    return new Served(app.operationsFor(address, surface) ?? new Map());
  }

  /** Whether the address answers this operation. */
  has(operation: string): boolean {
    return this.operations.has(operation);
  }

  /** Whether an error is a refusal the operation declares, past the validation it already passed. */
  declines(operation: string, error: unknown): boolean {
    if (!(error instanceof FougereError) || error.code === ErrorCode.VALIDATION_FAILED) return false;

    return this.operations.get(operation)?.errors?.includes(error.code) ?? false;
  }
}
