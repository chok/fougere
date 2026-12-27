import type { ErrorCode, ErrorKind } from './ErrorCode.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';

/** An error as it crosses a process or reaches a page, where its class does not. */
export interface ErrorDescriptor extends Omit<FougereErrorOptions, 'cause'> {
  code: ErrorCode;
  kind?: ErrorKind;
  message: string;
}
