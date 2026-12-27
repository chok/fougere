import type { ErrorKind } from '../ErrorCode.js';
import { OutageError } from '../OutageError.js';

/** What serves it does not answer. */
export class ServiceUnavailableError extends OutageError {
  static override readonly kind: ErrorKind = 'SERVICE_UNAVAILABLE';
}
