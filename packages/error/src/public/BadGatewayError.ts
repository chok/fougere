import type { ErrorKind } from '../ErrorCode.js';
import { OutageError } from '../OutageError.js';

/** Another process answered something unreadable. */
export class BadGatewayError extends OutageError {
  static override readonly errorName: string = 'BadGatewayError';
  static override readonly kind: ErrorKind = 'BAD_GATEWAY';
}
