import type { App } from '@fougere/core';
import { Caller } from './Caller.js';

type State = Record<string, unknown>;

/** One request and who makes it, read once and only when a door asks; the browser is told when the session was extended. */
export class Visit {
  private caller?: Promise<Caller | undefined>;

  constructor(
    private readonly app: App,
    private readonly headers: Headers,
    private readonly given?: State,
  ) {}

  /** What the host resolved itself, else what the cookie says. */
  readonly state = async (): Promise<State> => {
    if (this.given) return this.given;
    this.caller ??= Caller.in(this.app, this.headers);

    return (await this.caller)?.state ?? {};
  };

  /** The response, with the cookies that keep the person signed in. */
  async answered(response: Response): Promise<Response> {
    const cookies = (await this.caller?.catch(() => undefined))?.cookies ?? [];
    if (cookies.length === 0) return response;

    const headers = new Headers(response.headers);
    for (const cookie of cookies) headers.append('set-cookie', cookie);

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}
