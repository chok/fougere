import { NotFoundError, type FrondCall } from '@fougere/core/contract';

export interface SessionView<User = Record<string, unknown>> {
  user: User | null;
}

/** What sends a call: `AppClient` from a page, the app itself from a server. */
export interface CallSender {
  send(call: FrondCall): Promise<unknown>;
}

/** Who is signed in, asked of the auth frond — nobody where no frond answers it. */
export class CurrentSession {
  private static readonly CALL: FrondCall = { address: 'session', op: 'get' };

  constructor(private readonly sender: CallSender) {}

  /** Whether another person is signed in, or nobody any more: what is on screen was read for the first one. */
  static isAnother(before: SessionView, after: SessionView): boolean {
    return JSON.stringify(before.user ?? null) !== JSON.stringify(after.user ?? null);
  }

  async read<User = Record<string, unknown>>(): Promise<SessionView<User>> {
    try {
      return (await this.sender.send(CurrentSession.CALL)) as SessionView<User>;
    } catch (failure) {
      if (failure instanceof NotFoundError) return { user: null };
      throw failure;
    }
  }
}
