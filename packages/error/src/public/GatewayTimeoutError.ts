import { OutageError } from '../OutageError.js';

/** Another process took too long. */
export class GatewayTimeoutError extends OutageError {
  static override readonly errorName: string = 'GatewayTimeoutError';
  static override readonly kind = 'GATEWAY_TIMEOUT';
}
