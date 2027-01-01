import type { ResponseResult } from '@fougere/http';
import type { RestRequest } from './RestRequest.js';

/**
 * The port REST's wrappers stand in front of; a wrapper throwing before `inner.answer` refuses the request.
 * Ex: `implements Partial<Rest>` for a frond, `extends Rest<NoteHandler>` for a handler.
 *
 * Documented: [surfaces](https://fougere.dev/docs/serve/rest-graphql).
 */
export abstract class Rest<H = never> {
  declare private readonly standsAt?: H;

  constructor(protected readonly inner?: Rest<H>) {}

  /** The request, answered by the method named after its op when there is one, by what comes next otherwise. */
  answer(request: RestRequest): Promise<ResponseResult> {
    const own = (this as unknown as Record<string, unknown>)[request.operation];
    if (typeof own === 'function')
      return own.call(this, request) as Promise<ResponseResult>;
    if (!this.inner)
      throw new Error(
        `${this.constructor.name} extends Rest and handed no inner to super: write super(inner).`,
      );

    return this.inner.answer(request);
  }
}
