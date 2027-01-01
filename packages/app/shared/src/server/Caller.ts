import { ServiceUnavailableError, type App } from '@fougere/core';
import { authOf } from './auth.js';

interface SignedIn {
  session: { userId: string; token?: string };
  user: Record<string, unknown>;
}

interface SessionApi {
  getSession(asked: {
    headers: Headers;
    query: { disableRefresh: boolean };
    returnHeaders: true;
  }): Promise<{ headers: Headers; response: SignedIn | null }>;
}

export interface CallerOptions {
  /** `false` where no cookie can be sent back: the session is then read, and not extended. */
  extend?: boolean;
}

/** Who a request comes from, when its cookie names a session of the auth this process serves. */
export class Caller {
  private constructor(
    readonly user: SignedIn['user'],
    readonly session: SignedIn['session'],
    /** What the browser has to be sent, once a visit extended the session. */
    readonly cookies: readonly string[],
  ) {}

  /** Nobody when no session answers the cookie; a session nothing could read is an outage, never nobody. */
  static async in(
    app: App,
    headers: Headers,
    { extend = true }: CallerOptions = {},
  ): Promise<Caller | undefined> {
    const auth = authOf(app);
    if (!auth || !headers.get('cookie')) return undefined;

    try {
      const { response, headers: sent } = await (
        auth.api as unknown as SessionApi
      ).getSession({ headers, query: { disableRefresh: !extend }, returnHeaders: true });

      return response?.session && response.user
        ? new Caller(response.user, response.session, sent.getSetCookie())
        : undefined;
    } catch (failure) {
      if ((failure as { statusCode?: number }).statusCode === 401) return undefined;
      throw new ServiceUnavailableError(
        'The sessions cannot be read, so nobody can tell who is signed in.',
        { cause: failure },
      );
    }
  }

  /** What a call carries of it: the session without its token. */
  get state(): Record<string, unknown> {
    const { token: _token, ...session } = this.session;

    return { user: this.user, session };
  }
}
