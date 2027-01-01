import {
  BadGatewayError,
  BadRequestError,
  GatewayTimeoutError,
  ServiceUnavailableError,
  ValidationFailedError,
  type ErrorCode,
  type ErrorKind,
} from '@fougere/error';
import type { OperationKind } from './OperationKind.js';

/** An error an operation refuses with: the class it throws, or what a card says of it. Ex: `ConflictError`, `{ code: 'SOLD_OUT', kind: 'CONFLICT' }`. */
export interface DeclaredError {
  /** What a page reads. */
  readonly code: ErrorCode;
  /** What it is to who never heard of the code. */
  readonly kind: ErrorKind;
}

/** The little of an operation this reads — so a card op and an effective one both fit. */
export interface Refusable {
  kind?: OperationKind;
  input?: unknown;
  errors?: readonly DeclaredError[];
  /** Whether it answers in another process, or calls a frond that does. */
  remote?: boolean;
}

/**
 * Everything an operation may refuse with: what it declares, and what follows from how it is called.
 * Ex: `new OperationRefusals({ kind: 'command', errors: [ConflictError] }).all` holds `BadRequestError` too.
 */
export class OperationRefusals {
  constructor(private readonly operation: Refusable) {}

  get all(): DeclaredError[] {
    const { errors = [], kind, input, remote } = this.operation;

    return OperationRefusals.once([
      ...errors,
      ServiceUnavailableError,
      ...(input === undefined ? [] : [ValidationFailedError]),
      ...(kind === 'command' ? [BadRequestError] : []),
      ...(remote ? [GatewayTimeoutError, BadGatewayError] : []),
    ]);
  }

  /** One of each code, sorted. */
  static once(errors: Iterable<DeclaredError>): DeclaredError[] {
    const byCode = new Map([...errors].map((error) => [error.code, error] as const));

    return [...byCode]
      .sort(([one], [other]) => (one < other ? -1 : 1))
      .map(([, error]) => error);
  }
}
