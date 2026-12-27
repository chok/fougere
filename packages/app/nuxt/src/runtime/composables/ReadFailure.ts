import { createError, setResponseStatus, type useRequestEvent } from '#imports';
import { ErrorParser, FougereError, type ErrorDescriptor } from '@fougere/core/contract';
import { statusOf } from '@fougere/http';

/** The refusal of a read, across what Nuxt keeps of an error: a status, and data the page is sent. */
export class ReadFailure {
  /** What Nuxt is given to keep; a row nobody finds makes the page it is on a 404. */
  static toNuxt(failure: unknown, event: ReturnType<typeof useRequestEvent>): Error {
    const refusal = failure instanceof FougereError ? failure : new FougereError((failure as Error).message);
    const statusCode = statusOf(refusal);
    if (event && statusCode === 404) setResponseStatus(event, statusCode);

    return createError({ statusCode, message: refusal.message, data: refusal.toJSON() });
  }

  /** The refusal as the app wrote it. Thrown by a page, it shows the error page with its own status. */
  static refusalIn(error: { data?: unknown; statusCode?: number } | undefined): FougereError | null {
    if (!error) return null;

    return Object.assign(ErrorParser.parse(error.data as ErrorDescriptor), { statusCode: error.statusCode, fatal: true });
  }
}
