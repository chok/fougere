import { FougereError, OutageError, PublicError, type ErrorDescriptor } from '@fougere/error';
import { Logger } from '../builtin/Logger.js';

const log = new Logger('error');

/** What a caller may read of anything thrown: a `PublicError` whole, the rest as `Internal error`. The log says every failure in full, and no refusal. */
export function toPublicError(thrown: unknown): ErrorDescriptor {
  if (thrown instanceof OutageError) log.error(lineOf(thrown), ...(thrown.cause === undefined ? [] : [thrown.cause]));
  if (thrown instanceof PublicError) return thrown.toJSON();

  const failure = thrown instanceof FougereError
    ? thrown
    : new FougereError((thrown as { message?: string })?.message ?? String(thrown), { cause: thrown });
  const { address, operation } = failure;
  log.error(lineOf(failure), failure.cause ?? failure);

  return new FougereError('Internal error', { address, operation }).toJSON();
}

const lineOf = ({ address, operation, message }: FougereError): string =>
  `${[address, operation].filter(Boolean).join('.') || 'internal'}: ${message}`;
