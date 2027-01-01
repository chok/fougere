import { FougereError, PublicError } from '@fougere/error';
import type { Create } from '@fougere/schema';
import { Logger } from '../builtin/Logger.js';
import type ErrorRecord from './ErrorRecord.js';

const log = new Logger('error');

/** What a caller may read of anything thrown: all of a `PublicError`, and of any other the id the log names it by. */
export function toPublicError(thrown: unknown): Create<ErrorRecord> {
  const error = FougereError.from(thrown);
  const { address, operation, trackingId } = error;
  if (!error.isRefusal())
    log.error([address, operation].filter(Boolean).join('.') || 'internal', error);

  return (
    error instanceof PublicError
      ? error
      : new FougereError('Internal error', { address, operation, trackingId })
  ).toJSON();
}
