import { FougereError, type App } from '@fougere/core';
import { FieldSet, lowerFirst, type SchemaView } from '@fougere/schema';

type Operations = NonNullable<ReturnType<App['operationsFor']>>;
type Contract = NonNullable<ReturnType<Operations['get']>>;

/** An entity where the app serves it: the operations of its address, and how a row of it is named. */
export class EntityAddress {
  readonly name: string;

  private readonly operations: Operations;

  constructor(
    readonly app: App,
    readonly entity: SchemaView,
    readonly surface?: string,
  ) {
    this.name = lowerFirst(entity.name ?? '');
    this.operations = app.operationsFor(this.name, surface) ?? new Map();
  }

  serves(...operations: string[]): boolean {
    return operations.every((operation) => this.operations.has(operation));
  }

  contractOf(operation: string): Contract | undefined {
    return this.operations.get(operation);
  }

  /** The parameter of an operation that names a row; `id` for one that says none. */
  rowParameter(operation: string): string {
    const bound = this.contractOf(operation)?.binding?.find(
      ({ source }) => source.kind === 'param' && source.identifies !== undefined,
    );

    return bound?.name ?? 'id';
  }

  /** The key of a row the app answered. */
  keyOf(row: object): string {
    const primary = new FieldSet(this.entity.getFields()).primary ?? 'id';

    return String((row as Record<string, unknown>)[primary]);
  }

  /** Whether an operation refuses for a reason of its own, past the validation the call already passed. */
  declines(operation: string, error: unknown): error is FougereError {
    if (!(error instanceof FougereError) || error.code === 'VALIDATION_FAILED')
      return false;

    return (
      this.contractOf(operation)?.errors?.some(
        (declared) => declared.code === error.code,
      ) ?? false
    );
  }
}
