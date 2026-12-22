/** The families an error belongs to, each named after its code. */
import type { ErrorCode } from './ErrorCode.js';
import { OutageError, PublicError } from './PublicError.js';

/** What was sent does not hold; `details` names each field. */
export class ValidationFailedError extends PublicError {
  static override readonly errorName: string = 'ValidationFailedError';
  override readonly code: ErrorCode = 'VALIDATION_FAILED';
  override readonly family = 'VALIDATION_FAILED';
}

/** The request itself cannot be read. */
export class BadRequestError extends PublicError {
  static override readonly errorName: string = 'BadRequestError';
  override readonly code: ErrorCode = 'BAD_REQUEST';
  override readonly family = 'BAD_REQUEST';
}

/** Nobody is signed in. */
export class UnauthorizedError extends PublicError {
  static override readonly errorName: string = 'UnauthorizedError';
  override readonly code: ErrorCode = 'UNAUTHORIZED';
  override readonly family = 'UNAUTHORIZED';
}

/** It has to be paid for first. */
export class PaymentRequiredError extends PublicError {
  static override readonly errorName: string = 'PaymentRequiredError';
  override readonly code: ErrorCode = 'PAYMENT_REQUIRED';
  override readonly family = 'PAYMENT_REQUIRED';
}

/** Someone is signed in, and may not do this. */
export class ForbiddenError extends PublicError {
  static override readonly errorName: string = 'ForbiddenError';
  override readonly code: ErrorCode = 'FORBIDDEN';
  override readonly family = 'FORBIDDEN';
}

/** Nothing answers that name. */
export class NotFoundError extends PublicError {
  static override readonly errorName: string = 'NotFoundError';
  override readonly code: ErrorCode = 'NOT_FOUND';
  override readonly family = 'NOT_FOUND';
}

/** It existed, and will not come back. */
export class GoneError extends PublicError {
  static override readonly errorName: string = 'GoneError';
  override readonly code: ErrorCode = 'GONE';
  override readonly family = 'GONE';
}

/** It contradicts what is already there. */
export class ConflictError extends PublicError {
  static override readonly errorName: string = 'ConflictError';
  override readonly code: ErrorCode = 'CONFLICT';
  override readonly family = 'CONFLICT';
}

/** Someone else holds it for now. */
export class LockedError extends PublicError {
  static override readonly errorName: string = 'LockedError';
  override readonly code: ErrorCode = 'LOCKED';
  override readonly family = 'LOCKED';
}

/** The law forbids showing it. */
export class UnavailableForLegalReasonsError extends PublicError {
  static override readonly errorName: string = 'UnavailableForLegalReasonsError';
  override readonly code: ErrorCode = 'UNAVAILABLE_FOR_LEGAL_REASONS';
  override readonly family = 'UNAVAILABLE_FOR_LEGAL_REASONS';
}

/** The address exists, and not this way. */
export class MethodNotAllowedError extends PublicError {
  static override readonly errorName: string = 'MethodNotAllowedError';
  override readonly code: ErrorCode = 'METHOD_NOT_ALLOWED';
  override readonly family = 'METHOD_NOT_ALLOWED';
}

/** What the caller relied on has changed. */
export class PreconditionFailedError extends PublicError {
  static override readonly errorName: string = 'PreconditionFailedError';
  override readonly code: ErrorCode = 'PRECONDITION_FAILED';
  override readonly family = 'PRECONDITION_FAILED';
}

/** More was sent than is read. */
export class PayloadTooLargeError extends PublicError {
  static override readonly errorName: string = 'PayloadTooLargeError';
  override readonly code: ErrorCode = 'PAYLOAD_TOO_LARGE';
  override readonly family = 'PAYLOAD_TOO_LARGE';
}

/** What was sent is in a form nothing here reads. */
export class UnsupportedMediaTypeError extends PublicError {
  static override readonly errorName: string = 'UnsupportedMediaTypeError';
  override readonly code: ErrorCode = 'UNSUPPORTED_MEDIA_TYPE';
  override readonly family = 'UNSUPPORTED_MEDIA_TYPE';
}

/** It is well formed, and makes no sense here. */
export class UnprocessableEntityError extends PublicError {
  static override readonly errorName: string = 'UnprocessableEntityError';
  override readonly code: ErrorCode = 'UNPROCESSABLE_ENTITY';
  override readonly family = 'UNPROCESSABLE_ENTITY';
}

/** The caller asks too often. */
export class TooManyRequestsError extends PublicError {
  static override readonly errorName: string = 'TooManyRequestsError';
  override readonly code: ErrorCode = 'TOO_MANY_REQUESTS';
  override readonly family = 'TOO_MANY_REQUESTS';
}

/** The caller took too long to send. */
export class RequestTimeoutError extends PublicError {
  static override readonly errorName: string = 'RequestTimeoutError';
  override readonly code: ErrorCode = 'REQUEST_TIMEOUT';
  override readonly family = 'REQUEST_TIMEOUT';
}

/** It is declared, and nothing does it yet. */
export class NotImplementedError extends PublicError {
  static override readonly errorName: string = 'NotImplementedError';
  override readonly code: ErrorCode = 'NOT_IMPLEMENTED';
  override readonly family = 'NOT_IMPLEMENTED';
}

/** Another process answered something unreadable. */
export class BadGatewayError extends OutageError {
  static override readonly errorName: string = 'BadGatewayError';
  override readonly code: ErrorCode = 'BAD_GATEWAY';
  override readonly family = 'BAD_GATEWAY';
}

/** What serves it does not answer. */
export class ServiceUnavailableError extends OutageError {
  static override readonly errorName: string = 'ServiceUnavailableError';
  override readonly code: ErrorCode = 'SERVICE_UNAVAILABLE';
  override readonly family = 'SERVICE_UNAVAILABLE';
}

/** Another process took too long. */
export class GatewayTimeoutError extends OutageError {
  static override readonly errorName: string = 'GatewayTimeoutError';
  override readonly code: ErrorCode = 'GATEWAY_TIMEOUT';
  override readonly family = 'GATEWAY_TIMEOUT';
}
