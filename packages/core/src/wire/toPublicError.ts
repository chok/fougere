import { Failure, FougereError, PublicError, type ErrorDescriptor } from '@fougere/error';
import { Logger } from '../builtin/Logger.js';

const log = new Logger('error');

/** What a caller may read of anything thrown: a refusal whole, a failure under the id the log names it by — its message too when it is a `PublicError`. */
export function toPublicError(thrown: unknown): ErrorDescriptor {
  const error = FougereError.from(thrown);
  if (error.isRefusal()) return error.toJSON();

  const failure = Failure.of(thrown);
  const { address, operation } = error;
  if (!failure.isWritten) {
    failure.write([address, operation].filter(Boolean).join('.') || 'internal', thrown, (text, ...args) => log.error(text, ...args));
  }
  Failure.forget(thrown);
  const said = thrown instanceof PublicError ? thrown.toJSON() : new FougereError('Internal error', { address, operation }).toJSON();

  return { ...said, id: failure.id };
}
