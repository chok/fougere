import { type ErrorKind, PublicError } from '@fougere/error';

const STATUS: Readonly<Record<ErrorKind, number>> = {
  VALIDATION_FAILED: 422,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  PAYMENT_REQUIRED: 402,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  GONE: 410,
  CONFLICT: 409,
  LOCKED: 423,
  UNAVAILABLE_FOR_LEGAL_REASONS: 451,
  METHOD_NOT_ALLOWED: 405,
  PRECONDITION_FAILED: 412,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  REQUEST_TIMEOUT: 408,
  NOT_IMPLEMENTED: 501,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
};

/** The status an error answers with: its kind's when a caller may read it, 500 for the rest. */
export function statusOf(thrown: unknown): number {
  return thrown instanceof PublicError ? STATUS[thrown.kind] : 500;
}
