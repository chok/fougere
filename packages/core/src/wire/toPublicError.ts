import { FougereError, PublicError, type ErrorDescriptor } from '@fougere/error';
import { Logger } from '../builtin/Logger.js';

const log = new Logger('error');

/** What a caller may read of anything thrown: a refusal whole, a failure under the id the log names it by — its message too when it is a `PublicError`. */
export function toPublicError(thrown: unknown): ErrorDescriptor {
  const error = FougereError.from(thrown);
  if (error.isRefusal()) return error.toJSON();

  const { address, operation, id } = error;
  if (!error.isWritten) error.writeTo(log, [address, operation].filter(Boolean).join('.') || 'internal');
  const json = error instanceof PublicError ? error.toJSON() : new FougereError('Internal error', { address, operation }).toJSON();

  return { ...json, id };
}
