import type { ErrorKind } from '../ErrorCode.js';
import { OutageError } from '../OutageError.js';

export class ServiceUnavailableError extends OutageError {
  static override readonly kind: ErrorKind = 'SERVICE_UNAVAILABLE';
}
