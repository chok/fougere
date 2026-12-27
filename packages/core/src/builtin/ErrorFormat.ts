import { FougereError } from '@fougere/error';

/** A `FougereError` as a line shows it. */
export class ErrorFormat {
  constructor(private readonly error: FougereError) {}

  /** Ex: `['#3fa9c1d2', TypeError]`, with `'could not list'` between them when it was thrown for another one. */
  parts(): unknown[] {
    const { id, message } = this.error;
    const cause = this.firstCause();
    const isSaidByCause = (cause as { message?: unknown }).message === message;

    return isSaidByCause ? [`#${id}`, cause] : [`#${id}`, message, cause];
  }

  /** What broke first, however many errors were thrown for it. */
  private firstCause(error = this.error): unknown {
    if (error.cause instanceof FougereError) return this.firstCause(error.cause);

    return error.cause ?? error;
  }
}
