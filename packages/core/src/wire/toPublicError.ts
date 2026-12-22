import { Failure, FougereError, outcomeOf, PublicError, type ErrorDescriptor } from '@fougere/error';
import { Logger } from '../builtin/Logger.js';

const log = new Logger('error');

/** What a caller may read of anything thrown: a refusal whole, a failure under the id the log names it by — its message too when it is a `PublicError`. */
export function toPublicError(thrown: unknown): ErrorDescriptor {
  if (outcomeOf(thrown).outcome === 'refused') return (thrown as PublicError).toJSON();

  const failure = Failure.of(thrown);
  const { address, operation } = (thrown ?? {}) as Partial<FougereError>;
  if (!failure.isWritten) {
    failure.write([address, operation].filter(Boolean).join('.') || 'internal', thrown, (text, ...args) => log.error(text, ...args));
  }
  Failure.forget(thrown);
  const said = thrown instanceof PublicError ? thrown.toJSON() : new FougereError('Internal error', { address, operation }).toJSON();

  return { ...said, id: failure.id };
}
