import { FougereError, type ErrorDescriptor } from './FougereError.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';
import { PublicError } from './PublicError.js';
import * as families from './families.js';

type Family = new (message: string, options?: FougereErrorOptions) => PublicError;

const byCode = new Map<string, Family>(Object.values(families).map((family) => [new family('').family, family] as const));

/** The class of a code this package knows — `ConflictError` for `CONFLICT`. */
export function familyOf(code: string): Family | undefined {
  return byCode.get(code);
}

/** The dual of `toJSON`: an error as its family, keeping the code it was sent under. */
export function errorFrom(json: unknown): FougereError {
  const sent = (typeof json === 'object' && json !== null ? json : {}) as Partial<Record<keyof ErrorDescriptor, unknown>>;
  const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
  const code = text(sent.code);
  const message = text(sent.message) ?? 'Unknown error';
  const options = { address: text(sent.address), operation: text(sent.operation), details: sent.details, id: text(sent.id) };

  const family = text(sent.family);
  const Known = familyOf(family ?? code ?? '');
  if (!Known && family === undefined) {
    const isKnown = code === 'INTERNAL_ERROR';

    return new FougereError(message, isKnown ? options : { ...options, details: { originalCode: code, details: sent.details } });
  }

  const error = new (Known ?? PublicError)(message, options);
  if (code !== undefined) Object.defineProperty(error, 'code', { value: code, enumerable: true });

  return error;
}
