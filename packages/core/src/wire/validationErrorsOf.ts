import type { ValidationError } from '@fougere/schema';
import { ValidationFailedError } from '@fougere/error';

/** The refusals behind a `VALIDATION_FAILED`, or nothing. */
export function validationErrorsOf(error: unknown): ValidationError[] | undefined {
  if (!(error instanceof ValidationFailedError)) return undefined;
  const errors = error.details?.errors;
  if (!Array.isArray(errors)) return undefined;
  const refusals = errors.filter(
    (entry): entry is ValidationError =>
      typeof entry === 'object' &&
      entry !== null &&
      Array.isArray((entry as ValidationError).path) &&
      typeof (entry as ValidationError).message === 'string',
  );

  return refusals.length === errors.length ? refusals : undefined;
}
