import type { ErrorKind } from '../ErrorCode.js';
import { OutageError } from '../OutageError.js';

export class BadGatewayError extends OutageError {
  static override readonly kind: ErrorKind = 'BAD_GATEWAY';
}
