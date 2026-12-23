import type { App } from '@fougere/core';
import { authOf } from './auth.js';

interface SignedIn {
  session: { userId: string; token?: string };
  user: Record<string, unknown>;
}

interface SessionApi {
  getSession(options: { headers: Headers }): Promise<SignedIn | null>;
}

/** Who a request comes from, when its cookie names a session of the auth this process serves. */
export class Caller {
  private constructor(readonly user: SignedIn['user'], readonly session: SignedIn['session']) {}

  static async of(app: App, headers: Headers): Promise<Caller | undefined> {
    const auth = authOf(app);
    if (!auth || !headers.get('cookie')) return undefined;

    try {
      const signedIn = await (auth.api as unknown as SessionApi).getSession({ headers });

      return signedIn?.session && signedIn.user ? new Caller(signedIn.user, signedIn.session) : undefined;
    } catch {
      return undefined;
    }
  }

  /** What a call carries of it: the session without its token. */
  get state(): Record<string, unknown> {
    const { token: _token, ...session } = this.session;

    return { user: this.user, session };
  }
}
