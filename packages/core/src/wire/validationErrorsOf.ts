import type { ValidationError } from '@fougere/schema';
import { ValidationFailedError } from '@fougere/error';

/** The refusals behind a `VALIDATION_FAILED`, or nothing. */
export function validationErrorsOf(error: unknown): ValidationError[] | undefined {
  if (!(error instanceof ValidationFailedError)) return undefined;
  const { details } = error;
  if (!Array.isArray(details)) return undefined;
  const refusals = details.filter(
    (entry): entry is ValidationError =>
      typeof entry === 'object' && entry !== null
      && Array.isArray((entry as ValidationError).path)
      && typeof (entry as ValidationError).message === 'string',
  );

  return refusals.length === details.length ? refusals : undefined;
}
