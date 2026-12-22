import { FougereError, PublicError, type ErrorDescriptor } from '@fougere/error';
import { Logger } from '../builtin/Logger.js';

const log = new Logger('error');

/** What a caller may read of anything thrown: a `PublicError` whole, the rest as `Internal error` — said in full in the log. */
export function toPublicError(thrown: unknown): ErrorDescriptor {
  if (thrown instanceof PublicError) return thrown.toJSON();

  const failure = thrown instanceof FougereError
    ? thrown
    : new FougereError((thrown as { message?: string })?.message ?? String(thrown), { cause: thrown });
  const { address, operation } = failure;
  log.error(`${[address, operation].filter(Boolean).join('.') || 'internal'}: ${failure.message}`, failure.cause ?? failure);

  return new FougereError('Internal error', { address, operation }).toJSON();
}
