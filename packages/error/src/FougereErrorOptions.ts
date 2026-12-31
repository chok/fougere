import type { ErrorDescriptor } from './ErrorDescriptor.js';

export interface FougereErrorOptions extends Omit<ErrorDescriptor, 'code' | 'kind' | 'message'> {
  cause?: unknown;
}
