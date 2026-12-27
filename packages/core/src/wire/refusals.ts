import type { ErrorCode, ErrorKind } from '@fougere/error';
import type { OperationKind } from './OperationKind.js';

/** What an operation refuses: the class it throws, or what a card says of it. Ex: `ConflictError`, `'CONFLICT'`, `{ code: 'SOLD_OUT', kind: 'CONFLICT' }`. */
export type DeclaredError = ErrorCode | { code: ErrorCode; kind: ErrorKind };

/** The little of an operation this reads — so a card op and an effective one both fit. */
export interface Refusable {
  kind?: OperationKind;
  input?: unknown;
  errors?: readonly DeclaredError[];
  /** Whether it answers in another process, or calls a frond that does. */
  remote?: boolean;
}

const IMPLIED: { code: ErrorCode; when: (op: Refusable) => boolean }[] = [
  { code: 'SERVICE_UNAVAILABLE', when: () => true },
  { code: 'VALIDATION_FAILED', when: (op) => op.input !== undefined },
  { code: 'BAD_REQUEST', when: (op) => op.kind === 'command' },
  { code: 'GATEWAY_TIMEOUT', when: (op) => op.remote === true },
  { code: 'BAD_GATEWAY', when: (op) => op.remote === true },
];

/** The code a page reads. */
export const codeOf = (error: DeclaredError): ErrorCode => (typeof error === 'string' ? error : error.code);

/** What it is to who never heard of the code. */
export const kindOf = (error: DeclaredError): ErrorCode => (typeof error === 'string' ? error : error.kind);

/** An error as a card writes it, where its class does not go. */
export function errorOnCard(error: DeclaredError): DeclaredError {
  if (typeof error === 'string') return error;
  const { code, kind } = error;

  return code === kind ? code : { code, kind };
}

/** One of each code, sorted. */
export function eachOnce(errors: Iterable<DeclaredError>): DeclaredError[] {
  const byCode = new Map([...errors].map((error) => [codeOf(error), error] as const));

  return [...byCode].sort(([one], [other]) => (one < other ? -1 : 1)).map(([, error]) => error);
}

/** Everything one operation can answer with, declared and implied, sorted. */
export function refusalsOf(op: Refusable): DeclaredError[] {
  return eachOnce([...op.errors ?? [], ...IMPLIED.filter((one) => one.when(op)).map((one) => one.code)]);
}
