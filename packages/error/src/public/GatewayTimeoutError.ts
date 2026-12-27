import { OutageError } from '../OutageError.js';

export class GatewayTimeoutError extends OutageError {
  static override readonly kind = 'GATEWAY_TIMEOUT';
}
